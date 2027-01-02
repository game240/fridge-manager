import { Controller, Get, Injectable, Module, Query } from '@nestjs/common';
import { Cron, ScheduleModule } from '@nestjs/schedule';
import { PrismaService } from './prisma.service';
import { addDays, dayDifference, kstDayStart } from './date.util';
import { PushController } from './push.controller';
import { PushService } from './push.service';

@Injectable()
export class AlertsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushService,
  ) {}
  async buildDailySummaryText(days = 2) {
    const items = await this.prisma.fridgeItem.findMany({
      where: { status: 'STORED', expiryDate: { lte: addDays(kstDayStart(), days + 1) } },
      include: { user: true },
      orderBy: { expiryDate: 'asc' },
    });
    const lines = items.map((item) => {
      const difference = dayDifference(item.expiryDate);
      const label = difference < 0 ? '기한 지남' : `D-${difference}`;
      return `- [${label}] ${item.name}${item.quantity > 1 ? ` ${item.quantity}개` : ''} (${item.user.name}, ${item.zone.toLowerCase()}${item.isShared ? '/공용' : ''})`;
    });
    return ['[공용 냉장고 반출입 관리 체계 유통기한 알림]', ...lines].join('\n');
  }
  @Cron('0 0 11 * * *', { timeZone: 'Asia/Seoul' })
  async scheduledSummary() {
    if (!this.push.publicKey) return;
    const today = kstDayStart();
    const day = new Date(today.getTime() + 9 * 3600000).toISOString().slice(0, 10);
    const eligible = { OR: [{ lastSummary: null }, { lastSummary: { lt: day } }] };
    const subscriptions = await this.prisma.pushSubscription.findMany({ where: eligible });
    for (const userId of new Set(subscriptions.map((sub) => sub.userId))) {
      const body = await this.summaryFor(userId, today);
      if (!body) continue;
      await Promise.all(
        subscriptions
          .filter((sub) => sub.userId === userId)
          .map(async (sub) => {
            const claim = await this.prisma.pushSubscription.updateMany({
              where: { id: sub.id, ...eligible },
              data: { lastSummary: day },
            });
            if (claim.count)
              await this.push.send(sub, { target: 'dashboard', tag: 'daily-' + day, body });
          }),
      );
    }
  }

  async summaryFor(userId: number, today: Date) {
    const stored = { userId, status: 'STORED' };
    const [requests, overdue, expiring] = await this.prisma.$transaction([
      this.prisma.consumptionRequest.findMany({
        where: { item: { userId } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        distinct: ['itemId', 'requesterId'],
        select: { status: true },
      }),
      this.prisma.fridgeItem.count({ where: { ...stored, expiryDate: { lt: today } } }),
      this.prisma.fridgeItem.count({
        where: { ...stored, expiryDate: { gte: today, lt: addDays(today, 3) } },
      }),
    ]);
    const pending = requests.filter((row) => row.status === 'PENDING').length;
    return [
      pending && '승인 대기 ' + pending + '건',
      overdue && '기한 지남 ' + overdue + '개',
      expiring && '곧 만료 ' + expiring + '개',
    ]
      .filter(Boolean)
      .join(' · ');
  }
}
@Controller('alerts')
class AlertsController {
  constructor(private readonly alerts: AlertsService) {}
  @Get('daily-summary') async summary(@Query('days') days?: string) {
    return { text: await this.alerts.buildDailySummaryText(days ? Number(days) : 2) };
  }
}
@Module({
  imports: [ScheduleModule.forRoot()],
  controllers: [AlertsController, PushController],
  providers: [AlertsService, PushService],
  exports: [PushService],
})
export class AlertsModule {}
