import {
  IsDateString,
  IsOptional,
  IsString,
  Length,
  IsIn,
} from 'class-validator';

export class CreateJobDto {
  @IsString()
  @Length(1, 120)
  company: string;

  @IsString()
  @Length(1, 120)
  position: string;

  @IsOptional()
  @IsDateString()
  appliedDate?: string;

  @IsOptional()
  @IsString()
  @Length(1, 120)
  applicationSource?: string;

  @IsOptional()
  @IsIn(['applied', 'interview', 'offer', 'rejected'])
  status?: 'applied' | 'interview' | 'offer' | 'rejected';

  @IsOptional()
  @IsDateString()
  responseDate?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsDateString()
  reminderDate?: string;
}
