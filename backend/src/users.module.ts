import { Body, Controller, Get, Module, Post } from '@nestjs/common';
import { IsHexColor, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { PrismaService } from './prisma.service';

class CreateUserDto {
  @IsString() @MinLength(1) @MaxLength(40) name!: string;
  @IsOptional() @IsHexColor() colorCode?: string;
}
@Controller('users')
class UsersController {
  constructor(private readonly prisma: PrismaService) {}
  @Get() list() { return this.prisma.user.findMany({ orderBy: { name: 'asc' } }); }
  @Post() create(@Body() body: CreateUserDto) {
    return this.prisma.user.create({ data: { name: body.name.trim(), colorCode: body.colorCode ?? '#3B82F6' } });
  }
}
@Module({ controllers: [UsersController] })
export class UsersModule {}

