import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { User } from '../users/user.entity';
import { JobAttachment } from './attachment.entity';

// Define enum for TypeScript type safety
export enum JobStatus {
  APPLIED = 'applied',
  INTERVIEW = 'interview',
  OFFER = 'offer',
  REJECTED = 'rejected',
}

@Entity()
export class Job {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  company: string;

  @Column()
  position: string;

  @Column({ type: 'date', nullable: true })
  appliedDate?: Date | null;

  @Column({ nullable: true })
  applicationSource?: string; // Email, LinkedIn, Referral, WhatsApp, etc.

  @Column({
    type: 'enum',
    enum: JobStatus, // use TypeScript enum
    default: JobStatus.APPLIED,
  })
  status: JobStatus;

  @Column({ type: 'date', nullable: true })
  responseDate?: Date | null;

  @Column({ nullable: true })
  notes?: string; // extra info like “Interview scheduled”

  @Column({ type: 'date', nullable: true })
  reminderDate?: Date | null; // to remind interview follow-up

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => User, (user) => user.jobs, {
    onDelete: 'CASCADE',
    eager: true,
  })
  user: User;

  @OneToMany(() => JobAttachment, (att) => att.job, {
    cascade: ['insert'],
    eager: true,
  })
  attachments?: JobAttachment[];
}
