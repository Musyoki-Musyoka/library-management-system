import { IsInt, IsPositive } from 'class-validator';

export class CreateBorrowRequestDto {
  @IsInt()
  @IsPositive()
  bookId!: number;
}