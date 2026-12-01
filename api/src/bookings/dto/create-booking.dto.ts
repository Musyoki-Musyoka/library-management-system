import { IsDateString, IsInt, IsPositive, Matches } from 'class-validator';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateBookingDto {
  @IsInt()
  @IsPositive()
  spaceId!: number;

  @IsDateString()
  date!: string;

  @Matches(TIME_PATTERN, { message: 'startTime must be HH:MM in 24-hour time' })
  startTime!: string;

  @Matches(TIME_PATTERN, { message: 'endTime must be HH:MM in 24-hour time' })
  endTime!: string;
}