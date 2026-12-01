import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  private toDateOnly(value: string): Date {
    return new Date(`${value}T00:00:00.000Z`);
  }

  async create(userId: number, dto: CreateBookingDto) {
    if (dto.endTime <= dto.startTime) {
      throw new BadRequestException('endTime must be after startTime');
    }

    const space = await this.prisma.space.findUnique({
      where: { id: dto.spaceId },
    });

    if (!space) {
      throw new NotFoundException(`Space ${dto.spaceId} not found`);
    }

    const date = this.toDateOnly(dto.date);

    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        date,
        status: BookingStatus.CONFIRMED,
        startTime: { lt: dto.endTime },
        endTime: { gt: dto.startTime },
      },
    });

    if (conflict) {
      throw new ConflictException(
        `This space is already booked from ${conflict.startTime} to ${conflict.endTime}`,
      );
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date,
        startTime: dto.startTime,
        endTime: dto.endTime,
      },
    });
  }

  findAll() {
    return this.prisma.booking.findMany({
      orderBy: [{ date: 'desc' }, { startTime: 'asc' }],
      include: {
        user: { select: { id: true, name: true, email: true } },
        space: { select: { id: true, name: true, capacity: true } },
      },
    });
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: [{ date: 'desc' }, { startTime: 'asc' }],
      include: { space: { select: { id: true, name: true } } },
    });
  }

  async cancel(id: number) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });

    if (!booking) {
      throw new NotFoundException(`Booking ${id} not found`);
    }

    return this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED },
    });
  }

  findSpaces() {
    return this.prisma.space.findMany({ orderBy: { name: 'asc' } });
  }
}