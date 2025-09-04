/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/unbound-method */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable prettier/prettier */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */

import {
  Controller,
  Delete,
  Get,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseFilePipeBuilder,
  Req,
  Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Express } from 'express';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JobsService } from './jobs.service';
import { Job } from './job.entity';

@Controller('jobs')
@UseGuards(JwtAuthGuard)
export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  private static uploadDirRoot() {
    return path.join(
      process.cwd(),
      process.env.UPLOAD_DIR || 'uploads',
      'screenshots',
    );
  }

  private static storage = diskStorage({
    destination: (_req, _file, cb) => {
      const dest = JobsController.uploadDirRoot();
      fs.mkdirSync(dest, { recursive: true });
      cb(null, dest);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const base = path
        .basename(file.originalname, ext)
        .replace(/[^a-zA-Z0-9-_]/g, '_');
      const unique = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      cb(null, `${base}_${unique}${ext}`);
    },
  });

  private static fileFilter(
    _req: any,
    file: Express.Multer.File,
    cb: (error: Error | null, acceptFile: boolean) => void,
  ) {
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else
      cb(
        new Error('Only image files are allowed (png, jpeg, webp, gif).'),
        false,
      );
  }

  private static sizeLimitBytes() {
    const mb = Number.parseInt(process.env.UPLOAD_MAX_SIZE_MB || '5', 10);
    return mb * 1024 * 1024;
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('screenshot', {
      storage: JobsController.storage,
      fileFilter: JobsController.fileFilter,
      limits: { fileSize: JobsController.sizeLimitBytes() },
    }),
  )
  createJob(
    jobData: any,
    @Req() req: any,
    @UploadedFile(
      new ParseFilePipeBuilder()
        .addMaxSizeValidator({ maxSize: JobsController.sizeLimitBytes() })
        .addFileTypeValidator({ fileType: /(png|jpe?g|webp|gif)$/ })
        .build({ fileIsRequired: false }),
    )
    file?: Express.Multer.File,
  ) {
    return this.jobsService.createJob(jobData, req.user, file);
  }

  @Get()
  getJobs(@Req() req: any) {
    return this.jobsService.getJobsByUser(req.user);
  }

  @Get('paginated')
  async findAll(
    @Query('page') page = '1',
    @Query('limit') limit = '10',
    @Query('sortBy') sortBy = 'createdAt',
    @Query('order') order: 'ASC' | 'DESC' = 'DESC',
  ) {
    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 10;

    const allowedSortFields: (keyof Job)[] = [
      'id',
      'company',
      'position',
      'appliedDate',
      'applicationSource',
      'status',
      'responseDate',
      'notes',
      'reminderDate',
      'createdAt',
      'updatedAt',
    ];
    const sortField: keyof Job = allowedSortFields.includes(sortBy as keyof Job)
      ? (sortBy as keyof Job)
      : 'createdAt';

    return this.jobsService.findAll({
      page: pageNum,
      limit: limitNum,
      sortBy: sortField,
      order,
    });
  }

  @Get(':id')
  getJob(@Param('id') id: string, @Req() req: any) {
    return this.jobsService.getJobById(id, req.user);
  }

  @Put(':id')
  updateJob(@Param('id') id: string, jobData: any, @Req() req: any) {
    return this.jobsService.updateJob(id, jobData, req.user);
  }

  @Delete(':id')
  deleteJob(@Param('id') id: string, @Req() req: any) {
    return this.jobsService.deleteJob(id, req.user);
  }

  @Post(':id/attachments')
  @UseInterceptors(
    FileInterceptor('screenshot', {
      storage: JobsController.storage,
      fileFilter: JobsController.fileFilter,
      limits: { fileSize: JobsController.sizeLimitBytes() },
    }),
  )
  async uploadAttachment(
    @Param('id') id: string,
    @UploadedFile(
      new ParseFilePipeBuilder()
        .addFileTypeValidator({ fileType: /(png|jpe?g|webp|gif)$/ })
        .build({ fileIsRequired: true }),
    )
    file: Express.Multer.File,
    @Req() req: any,
  ) {
    const att = await this.jobsService.addAttachment(id, req.user, file);
    return { attachment: att };
  }

  @Get(':id/attachments')
  listAttachments(@Param('id') id: string, @Req() req: any) {
    return this.jobsService.getAttachments(id, req.user);
  }

  @Get(':id/attachments/:attachmentId')
  async getAttachment(
    @Param('id') id: string,
    @Param('attachmentId') attachmentId: string,
    @Req() req: any,
    @Res() res: any,
  ) {
    const att = await this.jobsService.getAttachment(
      id,
      attachmentId,
      req.user,
    );
    if (!att.storagePath || !fs.existsSync(att.storagePath)) {
      res.status(HttpStatus.NOT_FOUND).send('File not found');
      return;
    }
    res.setHeader('Content-Type', att.mimeType || 'application/octet-stream');
    if (att.size) res.setHeader('Content-Length', att.size.toString());
    const safeName = (att.originalName || att.filename || 'attachment').replace(
      /"/g,
      '',
    );
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    fs.createReadStream(att.storagePath).pipe(res);
  }

  @Delete(':id/attachments/:attachmentId')
  deleteAttachment(
    @Param('id') id: string,
    @Param('attachmentId') attachmentId: string,
    @Req() req: any,
  ) {
    return this.jobsService.deleteAttachment(id, attachmentId, req.user);
  }
}
