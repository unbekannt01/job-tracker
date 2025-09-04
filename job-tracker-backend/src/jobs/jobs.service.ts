/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable prettier/prettier */
/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable prettier/prettier */
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import type { Repository } from 'typeorm';
import { Job, JobStatus } from './job.entity';
import type { User } from '../users/user.entity';
import { JobAttachment } from './attachment.entity';
import * as fs from 'node:fs';
import { InjectRepository } from '@nestjs/typeorm';

type JobInput = Partial<Omit<Job, 'user'>> & { user?: User };

@Injectable()
export class JobsService {
  constructor(
    @InjectRepository(Job)
    private jobRepository: Repository<Job>,
    @InjectRepository(JobAttachment)
    private attachmentRepository: Repository<JobAttachment>,
  ) {}

  /**
   * Create a new job
   */
  async createJob(
    jobData: JobInput,
    user: User,
    file?: Express.Multer.File,
  ): Promise<Job> {
    // Normalize status
    if (jobData.status) {
      const normalizedStatus = jobData.status.toLowerCase();
      if (!Object.values(JobStatus).includes(normalizedStatus as JobStatus)) {
        throw new BadRequestException(
          `Invalid status value. Allowed: ${Object.values(JobStatus).join(', ')}`,
        );
      }
      jobData.status = normalizedStatus as JobStatus;
    }

    // Convert empty string dates to null
    const dateFields: (keyof Job)[] = [
      'appliedDate',
      'responseDate',
      'reminderDate',
    ];
    dateFields.forEach((field) => {
      const value = jobData[field];
      if (!value || value === '') {
        (jobData as any)[field] = null; // type-safe null
      } else {
        (jobData as any)[field] = new Date(value as any); // convert to Date
      }
    });

    const job = this.jobRepository.create({ ...jobData, user });
    const saved = await this.jobRepository.save(job);
    if (file) {
      const attachment = this.attachmentRepository.create({
        job: saved,
        originalName: file.originalname,
        filename: file.filename,
        mimeType: file.mimetype,
        size: file.size,
        storagePath: file.path, // absolute path on disk
        publicUrl: undefined, // can be set later if serving statically
      });
      await this.attachmentRepository.save(attachment);
      // refresh job with attachments
      return this.getJobById(saved.id, user);
    }
    return saved;
  }

  /**
   * Get all jobs for a specific user
   */
  async getJobsByUser(user: User): Promise<Job[]> {
    return this.jobRepository.find({
      where: { user: { id: user.id } }, // only UUID
      relations: ['user'],
    });
  }

  /**
   * Get a single job by ID
   */
  async getJobById(id: string, user: User): Promise<Job> {
    const job = await this.jobRepository.findOne({
      where: { id, user: { id: user.id } }, // only UUID
      relations: ['user'],
    });
    if (!job) throw new NotFoundException('Job not found');
    return job;
  }

  /**
   * Update a job
   */
  async updateJob(id: string, jobData: JobInput, user: User): Promise<Job> {
    const job = await this.getJobById(id, user);

    if (jobData.status) {
      const normalizedStatus = jobData.status.toLowerCase();
      if (!Object.values(JobStatus).includes(normalizedStatus as JobStatus)) {
        throw new BadRequestException(
          `Invalid status value. Allowed: ${Object.values(JobStatus).join(', ')}`,
        );
      }
      jobData.status = normalizedStatus as JobStatus;
    }

    // Normalize dates
    const dateFields: (keyof Job)[] = [
      'appliedDate',
      'responseDate',
      'reminderDate',
    ];
    dateFields.forEach((field) => {
      const value = jobData[field];
      if (!value || value === '') {
        (jobData as any)[field] = null;
      } else {
        (jobData as any)[field] = new Date(value as any);
      }
    });

    Object.assign(job, jobData);
    return this.jobRepository.save(job);
  }

  /**
   * Delete a job
   */
  async deleteJob(id: string, user: User): Promise<void> {
    const job = await this.getJobById(id, user);
    const attachments = await this.attachmentRepository.find({
      where: { job: { id: job.id } },
    });
    for (const att of attachments) {
      this.removeFileSafe(att.storagePath);
    }
    await this.jobRepository.remove(job);
  }

  private removeFileSafe(filePath?: string) {
    if (!filePath) return;
    try {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch {
      // ignore unlink errors
    }
  }

  async addAttachment(jobId: string, user: User, file: Express.Multer.File) {
    const job = await this.getJobById(jobId, user);
    const att = this.attachmentRepository.create({
      job,
      originalName: file.originalname,
      filename: file.filename,
      mimeType: file.mimetype,
      size: file.size,
      storagePath: file.path,
    });
    return this.attachmentRepository.save(att);
  }

  async getAttachments(jobId: string, user: User) {
    await this.getJobById(jobId, user); // ensure ownership
    return this.attachmentRepository.find({
      where: { job: { id: jobId } },
      order: { createdAt: 'DESC' },
    });
  }

  async getAttachment(jobId: string, attachmentId: string, user: User) {
    await this.getJobById(jobId, user); // ensure ownership
    const att = await this.attachmentRepository.findOne({
      where: { id: attachmentId, job: { id: jobId } },
    });
    if (!att) throw new NotFoundException('Attachment not found');
    return att;
  }

  async deleteAttachment(jobId: string, attachmentId: string, user: User) {
    await this.getJobById(jobId, user); // ensure ownership
    const att = await this.attachmentRepository.findOne({
      where: { id: attachmentId, job: { id: jobId } },
    });
    if (!att) throw new NotFoundException('Attachment not found');
    this.removeFileSafe(att.storagePath);
    await this.attachmentRepository.remove(att);
    return { success: true };
  }

  /**
   * Find jobs with reminder date
   */
  async findJobsWithReminders(date: string): Promise<Job[]> {
    return this.jobRepository
      .createQueryBuilder('job')
      .where('DATE(job.reminderDate) = :date', { date })
      .getMany();
  }

  /**
   * Paginated list of jobs
   */
  async findAll({
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    order = 'DESC',
  }: {
    page?: number;
    limit?: number;
    sortBy?: keyof Job;
    order?: 'ASC' | 'DESC';
  }): Promise<{
    data: Job[];
    total: number;
    page: number;
    limit: number;
  }> {
    const [result, total] = await this.jobRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { [sortBy]: order },
    });

    return {
      data: result,
      total,
      page,
      limit,
    };
  }
}
