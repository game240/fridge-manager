import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  Post,
  Put,
  ServiceUnavailableException,
} from '@nestjs/common';
import { IsInt, IsPositive, IsString, Matches, MaxLength } from 'class-validator';
import { PrismaService } from './prisma.service';
import { allowedEndpoint, PushService } from './push.service';

class SubscriptionProof {
  @IsInt() @IsPositive() userId!: number;
  @IsString() @MaxLength(2048) endpoint!: string;
  @Matches(/^[A-Za-z0-9_-]{22}$/) auth!: string;
}
class RegisterSubscription extends SubscriptionProof {
  @Matches(/^B[A-Za-z0-9_-]{86}$/) p256dh!: string;
}

@Controller('alerts/push')
export class PushController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushService,
  ) {}

  @Get('config')
  config() {
    return { publicKey: this.push.publicKey };
  }

  @Put('subscription')
  async register(@Body() body: RegisterSubscription) {
    if (!this.push.publicKey) throw new ServiceUnavailableException();
    const { userId, endpoint, auth, p256dh } = body;
    if (
      !allowedEndpoint(endpoint) ||
      Buffer.from(p256dh, 'base64url')[0] !== 4 ||
      !(await this.prisma.user.findUnique({ where: { id: userId } }))
    )
      throw new BadRequestException();
    const sub = await this.prisma.pushSubscription.upsert({
      where: { endpoint },
      create: { userId, endpoint, auth, p256dh },
      update: {},
    });
    if (sub.userId !== userId || sub.auth !== auth || sub.p256dh !== p256dh) {
      throw new ConflictException('기존 알림 연결을 해제한 뒤 다시 시도해 주세요.');
    }
    return { connection: sub.id };
  }

  @Post('subscription/status')
  @HttpCode(200)
  async status(@Body() proof: SubscriptionProof) {
    const sub = await this.prisma.pushSubscription.findFirst({
      where: { ...proof },
      select: { id: true },
    });
    return { connection: sub?.id ?? null };
  }

  @Delete('subscription')
  async remove(@Body() proof: SubscriptionProof) {
    await this.prisma.pushSubscription.deleteMany({ where: { ...proof } });
    return { connection: null };
  }

  @Post('test')
  @HttpCode(202)
  async test(@Body() proof: SubscriptionProof) {
    if (!this.push.publicKey) throw new ServiceUnavailableException();
    const { connection } = await this.status(proof);
    if (!connection) throw new BadRequestException('알림 연결을 확인해 주세요.');
    if (!this.push.scheduleTest(connection))
      throw new HttpException('이미 테스트를 예약했어요.', 429);
    return { scheduled: true };
  }
}
