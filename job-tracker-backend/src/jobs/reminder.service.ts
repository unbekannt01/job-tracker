import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { JobsService } from './jobs.service';
import { MailService } from '../mail/mail.service';

@Injectable()
export class ReminderService {
  private readonly logger = new Logger(ReminderService.name);

  constructor(
    private readonly jobsService: JobsService,
    private readonly mailService: MailService,
  ) {}

  // Run every day at 9 AM
  @Cron(CronExpression.EVERY_DAY_AT_9AM)
  async checkReminders() {
    const today = new Date().toISOString().split('T')[0];
    const jobs = await this.jobsService.findJobsWithReminders(today);

    for (const job of jobs) {
      const formattedDate = job.reminderDate
        ? job.reminderDate.toISOString().split('T')[0]
        : 'N/A';

      const message = `Reminder: Follow up with ${job.company} for ${job.position} (Reminder date: ${formattedDate})`;

      this.logger.warn(message);

      // send mail to job.user.email
      if (job.user?.email) {
        await this.mailService.sendMail(
          job.user.email,
          'Job Reminder',
          message,
        );
      }
    }
  }
}
