// src/types/job.ts
export type JobStatus = "applied" | "interview" | "offer" | "rejected";

export interface Job {
  id?: string;
  company: string;
  position: string;
  appliedDate?: string;
  applicationSource?: string;
  status: JobStatus;
  responseDate?: string;
  notes?: string;
  reminderDate?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Attachment {
  id?: string;
  filename: string;
  mime?: string;
  size?: number;
  url?: string;
  path?: string;
  createdAt?: string;
}

export interface Job {
  attachments?: Attachment[];
}
