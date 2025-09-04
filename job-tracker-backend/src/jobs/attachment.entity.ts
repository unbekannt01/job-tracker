import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { Job } from './job.entity';

@Entity()
export class JobAttachment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @ManyToOne(() => Job, (job) => job.attachments, {
    onDelete: 'CASCADE',
  })
  job: Job;

  @Column()
  originalName: string;

  @Column()
  filename: string;

  @Column()
  mimeType: string;

  @Column({ type: 'bigint' })
  size: number;

  // Absolute path on disk (server-side use)
  @Column()
  storagePath: string;

  // Optional relative URL for convenience (e.g., when later serving via CDN/static)
  @Column({ nullable: true })
  publicUrl?: string;

  @CreateDateColumn()
  createdAt: Date;
}
