import { BorrowStatus } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateBorrowStatusDto {
  @IsEnum(BorrowStatus)
  status!: BorrowStatus;
}