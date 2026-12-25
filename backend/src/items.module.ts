import { Body, Controller, Delete, Get, Module, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { IsBoolean, IsIn, IsInt, IsOptional, IsPositive, IsString, MaxLength, MinLength } from 'class-validator';
import { PrismaService } from './prisma.service';
import { STATUSES, ZONES } from './constants';
import { parseKstDate } from './date.util';

class CreateItemDto {
  @IsString() @MinLength(1) @MaxLength(80) name!: string;
  @IsIn(ZONES) zone!: string;
  @IsBoolean() isShared!: boolean;
  @IsInt() @IsPositive() quantity!: number;
  @IsString() expiryDate!: string;
  @IsInt() @IsPositive() userId!: number;
}
class UpdateItemDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(80) name?: string;
  @IsOptional() @IsInt() @IsPositive() quantity?: number;
  @IsOptional() @IsString() expiryDate?: string;
  @IsOptional() @IsIn(STATUSES) status?: string;
  @IsOptional() @IsBoolean() isShared?: boolean;
  @IsOptional() @IsIn(ZONES) zone?: string;
}
@Controller('items')
class ItemsController {
  constructor(private readonly prisma: PrismaService) {}
  @Get() list(@Query('zone') zone?: string, @Query('mineUserId') mineUserId?: string, @Query('expiringDays') expiringDays?: string, @Query('status') status = 'STORED') {
    const where: Record<string, unknown> = { status };
    if (zone) where.zone = zone;
    if (mineUserId) where.userId = Number(mineUserId);
    if (expiringDays) {
      const end = new Date(Date.now() + Number(expiringDays) * 86400000);
      where.expiryDate = { lte: end };
    }
    return this.prisma.fridgeItem.findMany({ where, include: { user: true }, orderBy: [{ expiryDate: 'asc' }, { createdAt: 'asc' }] });
  }
  @Post() create(@Body() body: CreateItemDto) {
    return this.prisma.fridgeItem.create({ data: { name: body.name.trim(), zone: body.zone, isShared: body.isShared, quantity: body.quantity, expiryDate: parseKstDate(body.expiryDate), userId: body.userId }, include: { user: true } });
  }
  @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateItemDto) {
    const data: Record<string, unknown> = { ...body };
    if (body.name) data.name = body.name.trim();
    if (body.expiryDate) data.expiryDate = parseKstDate(body.expiryDate);
    return this.prisma.fridgeItem.update({ where: { id }, data, include: { user: true } });
  }
  @Delete(':id') remove(@Param('id', ParseIntPipe) id: number) { return this.prisma.fridgeItem.delete({ where: { id } }); }
}
@Module({ controllers: [ItemsController] })
export class ItemsModule {}

