import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto.js';
import { calculateFine } from './fine-calculator.js';

const LOAN_PERIOD_DAYS = 14;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

const ACTIVE_STATUSES: BorrowStatus[] = [
  BorrowStatus.REQUESTED,
  BorrowStatus.APPROVED,
  BorrowStatus.BORROWED,
  BorrowStatus.OVERDUE,
];

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({
      where: { id: dto.bookId },
      select: { id: true, title: true, author: true, availableCopies: true },
    });

    if (!book) {
      throw new NotFoundException(`Book ${dto.bookId} not found`);
    }

    if (book.availableCopies < 1) {
      throw new ConflictException(
        'No copies of this book are currently available',
      );
    }

    const existing = await this.prisma.borrowRequest.findFirst({
      where: {
        userId,
        bookId: dto.bookId,
        status: { in: ACTIVE_STATUSES },
      },
    });

    if (existing) {
      throw new ConflictException(
        'You already have an open request for this book',
      );
    }

    return this.prisma.borrowRequest.create({
      data: {
        userId,
        bookId: book.id,
        bookTitle: book.title,
        bookAuthor: book.author,
      },
    });
  }

  findAll() {
    return this.prisma.borrowRequest.findMany({
      orderBy: { requestDate: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        book: { select: { id: true, title: true, author: true } },
      },
    });
  }

  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestDate: 'desc' },
      include: { book: { select: { id: true, title: true, author: true } } },
    });
  }

  async updateStatus(id: number, status: BorrowStatus) {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.borrowRequest.findUnique({ where: { id } });

      if (!request) {
        throw new NotFoundException(`Borrow request ${id} not found`);
      }

      if (status === BorrowStatus.BORROWED) {
        if (
          request.status === BorrowStatus.BORROWED ||
          request.status === BorrowStatus.RETURNED ||
          request.status === BorrowStatus.CANCELLED
        ) {
          throw new BadRequestException(
            `Cannot lend a request that is already ${request.status}`,
          );
        }

        const stock = await tx.book.updateMany({
          where: { id: request.bookId, availableCopies: { gt: 0 } },
          data: { availableCopies: { decrement: 1 } },
        });

        if (stock.count === 0) {
          throw new ConflictException('No copies left to lend');
        }

        const dueDate = new Date(Date.now() + LOAN_PERIOD_DAYS * MS_PER_DAY);

        return tx.borrowRequest.update({
          where: { id },
          data: { status: BorrowStatus.BORROWED, dueDate },
        });
      }

      if (status === BorrowStatus.RETURNED) {
        if (
          request.status !== BorrowStatus.BORROWED &&
          request.status !== BorrowStatus.OVERDUE
        ) {
          throw new BadRequestException(
            'Only borrowed or overdue books can be returned',
          );
        }

        const returnDate = new Date();
        const fineAmount = request.dueDate
          ? calculateFine(request.dueDate, returnDate)
          : 0;

        await tx.book.update({
          where: { id: request.bookId },
          data: { availableCopies: { increment: 1 } },
        });

        return tx.borrowRequest.update({
          where: { id },
          data: { status: BorrowStatus.RETURNED, returnDate, fineAmount },
        });
      }

      return tx.borrowRequest.update({ where: { id }, data: { status } });
    });
  }
}