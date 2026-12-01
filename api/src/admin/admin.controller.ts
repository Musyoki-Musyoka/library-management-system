import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { BorrowRequestsService } from '../borrow-requests/borrow-requests.service.js';
import { UpdateBorrowStatusDto } from '../borrow-requests/dto/update-borrow-status.dto.js';
import { BookingsService } from '../bookings/bookings.service.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('LIBRARIAN')
export class AdminController {
  constructor(
    private readonly borrowRequestsService: BorrowRequestsService,
    private readonly bookingsService: BookingsService,
  ) {}

  @Get('borrow-requests')
  listBorrowRequests() {
    return this.borrowRequestsService.findAll();
  }

  @Patch('borrow-requests/:id')
  updateBorrowRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBorrowStatusDto,
  ) {
    return this.borrowRequestsService.updateStatus(id, dto.status);
  }

  @Get('bookings')
  listBookings() {
    return this.bookingsService.findAll();
  }
}