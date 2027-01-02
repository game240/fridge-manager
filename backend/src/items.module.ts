import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Module,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsPositive, IsString, MaxLength, MinLength } from 'class-validator';
import { PrismaService } from './prisma.service';
import { AlertsModule } from './alerts.module';
import { PushService } from './push.service';
import { ZONES } from './constants';
import { addDays, kstDayStart, parseKstDate } from './date.util';

class CreateItemDto {
  @IsString() @MinLength(1) @MaxLength(80) name!: string;
  @IsIn(ZONES) zone!: string;
  @IsBoolean() isShared!: boolean;
  @IsInt() @IsPositive() quantity!: number;
  @IsString() expiryDate!: string;
  @IsInt() @IsPositive() userId!: number;
}
class ItemActionDto {
  @IsInt() @IsPositive() quantity!: number;
  @IsInt() @IsPositive() userId!: number;
}
class ConsumptionRequestDto {
  @IsInt() @IsPositive() quantity!: number;
  @IsInt() @IsPositive() userId!: number;
}
class ReviewConsumptionRequestDto {
  @IsInt() @IsPositive() userId!: number;
  @IsBoolean() approved!: boolean;
}
class UpdateItemDto {
  @IsInt() @IsPositive() userId!: number;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(80) name?: string;
  @IsOptional() @IsInt() @IsPositive() quantity?: number;
  @IsOptional() @IsString() expiryDate?: string;
  @IsOptional() @IsBoolean() isShared?: boolean;
  @IsOptional() @IsIn(ZONES) zone?: string;
}
class PaginationQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @IsPositive() page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @IsPositive() limit = 20;
}
class ExpiryItemsQueryDto extends PaginationQueryDto {
  @IsIn(['overdue', 'expiring']) state!: 'overdue' | 'expiring';
  @IsOptional() @IsIn(ZONES) zone?: string;
  @IsOptional() @Type(() => Number) @IsInt() @IsPositive() mineUserId?: number;
}
@Controller('items')
export class ItemsController {
  constructor(private readonly prisma: PrismaService, private readonly push: PushService) {}
  @Get('history/:id')
  async historyEntry(@Param('id', ParseIntPipe) id: number) {
    const entry = await this.prisma.fridgeItemHistory.findUnique({
      where: { id }, include: { user: true, item: { include: { user: true } } },
    });
    if (!entry) throw new NotFoundException();
    return entry;
  }
  @Get('expiry')
  async listExpiry(@Query() query: ExpiryItemsQueryDto) {
    const today = kstDayStart();
    const where: Record<string, unknown> = { status: 'STORED' };
    if (query.zone) where.zone = query.zone;
    if (query.mineUserId) where.userId = query.mineUserId;
    where.expiryDate =
      query.state === 'overdue'
        ? { lt: today }
        : { gte: today, lt: addDays(today, 3) };

    const page = Math.max(query.page || 1, 1);
    const limit = Math.min(Math.max(query.limit || 20, 1), 50);
    const [count, items] = await this.prisma.$transaction([
      this.prisma.fridgeItem.count({ where }),
      this.prisma.fridgeItem.findMany({
        where,
        include: { user: true },
        orderBy: [{ expiryDate: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { state: query.state, count, items, hasMore: page * limit < count };
  }
  @Get()
  async list(
    @Query('zone') zone?: string,
    @Query('mineUserId') mineUserId?: string,
    @Query('expiringDays') expiringDays?: string,
    @Query('status') status = 'STORED',
    @Query() pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    const where: Record<string, unknown> = { status };
    if (zone) where.zone = zone;
    if (mineUserId) where.userId = Number(mineUserId);
    if (expiringDays) {
      const end = new Date(Date.now() + Number(expiringDays) * 86400000);
      where.expiryDate = { lte: end };
    }
    const page = Math.max(pagination.page || 1, 1);
    const limit = Math.min(Math.max(pagination.limit || 20, 1), 50);
    const [total, items] = await this.prisma.$transaction([
      this.prisma.fridgeItem.count({ where }),
      this.prisma.fridgeItem.findMany({
        where,
        include: { user: true },
        orderBy: [{ expiryDate: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { items, total, hasMore: page * limit < total };
  }
  @Get('history')
  async listHistory(
    @Query('userId') userId?: string,
    @Query('action') action?: string,
    @Query() pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    if (action && !['CONSUMED', 'DISCARDED'].includes(action)) {
      throw new BadRequestException('Invalid history action');
    }
    const where: Record<string, unknown> = {};
    if (action) where.action = action;
    if (userId) where.userId = Number(userId);
    const page = Math.max(pagination.page || 1, 1);
    const limit = Math.min(Math.max(pagination.limit || 20, 1), 50);
    const [total, entries] = await this.prisma.$transaction([
      this.prisma.fridgeItemHistory.count({ where }),
      this.prisma.fridgeItemHistory.findMany({
        where,
        include: { user: true, item: { include: { user: true } } },
        orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);
    return { items: entries, total, hasMore: page * limit < total };
  }
  @Get('consumption-requests')
  async listConsumptionRequests(@Query('userId') userId?: string) {
    const requestedUserId = Number(userId);
    if (!Number.isInteger(requestedUserId) || requestedUserId <= 0) {
      throw new BadRequestException('User ID is required');
    }
    return this.prisma.consumptionRequest.findMany({
      where: { OR: [{ requesterId: requestedUserId }, { item: { userId: requestedUserId } }] },
      include: { requester: true, item: { include: { user: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
  @Post() create(@Body() body: CreateItemDto) {
    return this.prisma.fridgeItem.create({ data: { name: body.name.trim(), zone: body.zone, isShared: body.isShared, quantity: body.quantity, initialQuantity: body.quantity, expiryDate: parseKstDate(body.expiryDate), userId: body.userId }, include: { user: true } });
  }
  @Post(':id/consume') consume(@Param('id', ParseIntPipe) id: number, @Body() body: ItemActionDto) {
    return this.recordAction(id, body, 'CONSUMED');
  }
  @Post(':id/discard') discard(@Param('id', ParseIntPipe) id: number, @Body() body: ItemActionDto) {
    return this.recordAction(id, body, 'DISCARDED');
  }
  @Post(':id/consumption-requests')
  async requestConsumption(@Param('id', ParseIntPipe) id: number, @Body() body: ConsumptionRequestDto) {
    const request = await this.prisma.$transaction(async (tx) => {
      const item = await tx.fridgeItem.findUnique({ where: { id } });
      if (!item) throw new NotFoundException('Item not found');
      if (item.status !== 'STORED') throw new BadRequestException('Only stored items can be requested');
      if (body.quantity > item.quantity) throw new BadRequestException('Request quantity exceeds remaining quantity');
      if (item.userId === body.userId) throw new BadRequestException('The item owner can consume directly');
      const user = await tx.user.findUnique({ where: { id: body.userId } });
      if (!user) throw new BadRequestException('User not found');
      const existing = await tx.consumptionRequest.findFirst({
        where: { itemId: id, requesterId: body.userId, status: 'PENDING' },
      });
      if (existing) throw new BadRequestException('A consumption request is already pending');
      return tx.consumptionRequest.create({
        data: { itemId: id, requesterId: body.userId, quantity: body.quantity },
        include: { requester: true, item: { include: { user: true } } },
      });
    });
    const {item, requester: user} = request;
    this.push.notify(item.userId, body.userId, {
      target: 'approval', id: request.id, tag: 'request-' + request.id,
      body: `${user.name}님이 ${item.name} ${body.quantity}개를 먹고 싶어 해요.`,
    });
    return request;
  }
  @Patch('consumption-requests/:requestId')
  async reviewConsumptionRequest(
    @Param('requestId', ParseIntPipe) requestId: number,
    @Body() body: ReviewConsumptionRequestDto,
  ) {
    const result = await this.prisma.$transaction(async (tx) => {
      const request = await tx.consumptionRequest.findUnique({ where: { id: requestId }, include: { item: true } });
      if (!request) throw new NotFoundException('Consumption request not found');
      if (request.item.userId !== body.userId) throw new ForbiddenException('Only the item owner can review this request');
      if (request.status !== 'PENDING') throw new BadRequestException('This request has already been reviewed');
      if (body.approved && request.quantity > request.item.quantity) {
        throw new BadRequestException('Requested quantity exceeds remaining quantity');
      }
      return tx.consumptionRequest.update({
        where: { id: requestId, status: 'PENDING' },
        data: {
          status: body.approved ? 'APPROVED' : 'REJECTED',
          remainingQuantity: body.approved ? request.quantity : 0,
          reviewerId: body.userId,
          reviewedAt: new Date(),
        },
        include: { requester: true, item: { include: { user: true } } },
      });
    });
    this.push.notify(result.requesterId, body.userId, {
      target: 'result', id: requestId, tag: result.status + '-' + requestId,
      body: body.approved
        ? `${result.item.user.name}님이 ${result.item.name} ${result.quantity}개 먹기를 허락했어요.`
        : `${result.item.name} 먹기 요청이 거절되었어요.`,
    });
    return result;
  }
  @Delete('consumption-requests/:requestId')
  async cancelConsumptionRequest(
    @Param('requestId', ParseIntPipe) requestId: number,
    @Query('userId') userId?: string,
  ) {
    const requestedUserId = Number(userId);
    if (!Number.isInteger(requestedUserId) || requestedUserId <= 0) {
      throw new BadRequestException('User ID is required');
    }
    const request = await this.prisma.consumptionRequest.findUnique({
      where: { id: requestId },
      include: { item: true },
    });
    if (!request) throw new NotFoundException('Consumption request not found');
    if (request.item.userId !== requestedUserId) {
      throw new ForbiddenException('Only the item owner can cancel this request');
    }
    if (!['PENDING', 'APPROVED'].includes(request.status)) {
      throw new BadRequestException('Only pending or approved requests can be cancelled');
    }
    const cancelled = await this.prisma.consumptionRequest.updateMany({
      where: { id: requestId, status: request.status },
      data: {
        status: 'CANCELLED',
        remainingQuantity: 0,
        reviewerId: requestedUserId,
        reviewedAt: new Date(),
      },
    });
    if (!cancelled.count) throw new BadRequestException('Request state changed');
    this.push.notify(request.requesterId, requestedUserId, {
      target: 'result', id: requestId, tag: 'cancelled-' + requestId,
      body: `${request.item.name} 먹기 ${request.status === 'APPROVED' ? '허락이' : '요청이'} 취소되었어요.`,
    });
    return { id: requestId };
  }
  private async recordAction(id: number, body: ItemActionDto, action: 'CONSUMED' | 'DISCARDED') {
    const result = await this.prisma.$transaction(async (tx) => {
      const item = await tx.fridgeItem.findUnique({ where: { id } });
      if (!item) throw new NotFoundException('Item not found');
      if (item.status !== 'STORED') throw new BadRequestException('Only stored items can be updated');
      if (body.quantity > item.quantity) throw new BadRequestException('Action quantity exceeds remaining quantity');
      const user = await tx.user.findUnique({ where: { id: body.userId } });
      if (!user) throw new BadRequestException('User not found');

      let approvedRequestId: number | undefined;
      if (action === 'CONSUMED' && item.userId !== body.userId) {
        const request = await tx.consumptionRequest.findFirst({
          where: { itemId: id, requesterId: body.userId },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        });
        if (!request || request.status !== 'APPROVED' || request.remainingQuantity < body.quantity) {
          throw new ForbiddenException('Owner approval is required before consumption');
        }
        approvedRequestId = request.id;
      }
      const changed = await tx.fridgeItem.updateMany({
        where: { id, status: 'STORED', quantity: { gte: body.quantity } },
        data: { quantity: { decrement: body.quantity } },
      });
      if (changed.count !== 1) throw new BadRequestException('Item changed before consumption was recorded');

      const updated = await tx.fridgeItem.findUniqueOrThrow({ where: { id } });
      const status = updated.quantity === 0 ? action : 'STORED';
      await tx.fridgeItem.update({ where: { id }, data: { status } });
      const history = await tx.fridgeItemHistory.create({
        data: {
          itemId: id,
          action,
          quantity: body.quantity,
          remainingQuantity: updated.quantity,
          userId: body.userId,
        },
      });
      if (approvedRequestId) {
        const request = await tx.consumptionRequest.findUniqueOrThrow({ where: { id: approvedRequestId } });
        const remainingQuantity = request.remainingQuantity - body.quantity;
        await tx.consumptionRequest.update({
          where: { id: approvedRequestId },
          data: { remainingQuantity, status: remainingQuantity === 0 ? 'CONSUMED' : 'APPROVED' },
        });
      }
      return { history, actor: user.name, item: await tx.fridgeItem.findUniqueOrThrow({ where: { id }, include: { user: true } }) };
    });
    this.push.notify(result.item.userId, body.userId, {
      target: 'history', id: result.history.id, tag: 'history-' + result.history.id,
      body: `${result.actor}님이 ${result.item.name} ${body.quantity}개를 ${action === 'CONSUMED' ? '먹었어요' : '폐기했어요'}. ${result.item.quantity}개 남았어요.`,
    });
    return result.item;
  }
  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateItemDto) {
    const item = await this.prisma.fridgeItem.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Item not found');
    if (item.userId !== body.userId) {
      throw new ForbiddenException('Only the item owner can update this item');
    }
    const data: Record<string, unknown> = { ...body };
    delete data.userId;
    if (body.name) data.name = body.name.trim();
    if (body.expiryDate) data.expiryDate = parseKstDate(body.expiryDate);
    return this.prisma.fridgeItem.update({ where: { id }, data, include: { user: true } });
  }
  @Delete(':id') async remove(@Param('id', ParseIntPipe) id: number, @Query('userId') userId?: string) {
    const requestedUserId = Number(userId);
    if (!Number.isInteger(requestedUserId) || requestedUserId <= 0) {
      throw new BadRequestException('User ID is required');
    }
    const item = await this.prisma.fridgeItem.findUnique({
      where: { id },
      include: { _count: { select: { history: true } } },
    });
    if (!item) throw new NotFoundException('Item not found');
    if (item.userId !== requestedUserId) {
      throw new ForbiddenException('Only the item owner can delete this item');
    }
    if (item.status !== 'STORED') throw new BadRequestException('Processed items cannot be deleted');
    if (item._count.history > 0) {
      throw new BadRequestException('Items with history cannot be deleted');
    }
    await this.prisma.fridgeItem.delete({ where: { id } });
    return { id };
  }
}
@Module({ imports: [AlertsModule], controllers: [ItemsController] })
export class ItemsModule {}

