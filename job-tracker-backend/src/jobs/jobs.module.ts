import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobsService } from './jobs.service';
import { JobsController } from './jobs.controller';
import { Job } from './job.entity';
import { ReminderService } from './reminder.service';
import { MailModule } from 'src/mail/mail.module';
import { JobAttachment } from './attachment.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Job, JobAttachment]), MailModule],
  providers: [JobsService, ReminderService],
  controllers: [JobsController],
  exports: [JobsService],
})
export class JobsModule {}
