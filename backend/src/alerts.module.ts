import { Controller, Get, Injectable, Module, Query } from '@nestjs/common';
import { Cron, ScheduleModule } from '@nestjs/schedule';
import { PrismaService } from './prisma.service';
import { addDays, dayDifference, kstDayStart } from './date.util';

@Injectable()
class AlertsService {
  constructor(private readonly prisma: PrismaService) {}
  async buildDailySummaryText(days = 2) {
    const items = await this.prisma.fridgeItem.findMany({ where: { status: 'STORED', expiryDate: { lte: addDays(kstDayStart(), days + 1) } }, include: { user: true }, orderBy: { expiryDate: 'asc' } });
    const lines = items.map((item) => {
      const difference = dayDifference(item.expiryDate);
      const label = difference < 0 ? '기한 지남' : `D-${difference}`;
      return `- [${label}] ${item.name}${item.quantity > 1 ? ` ${item.quantity}개` : ''} (${item.user.name}, ${item.zone.toLowerCase()}${item.isShared ? '/공용' : ''})`;
    });
    return ['[공용 냉장고 반출입 관리 체계 유통기한 알림]', ...lines].join('\n');
  }
  @Cron('0 0 9 * * *', { timeZone: 'Asia/Seoul' }) async scheduledSummary() { await this.buildDailySummaryText(); }
}
@Controller('alerts')
class AlertsController {
  constructor(private readonly alerts: AlertsService) {}
  @Get('daily-summary') async summary(@Query('days') days?: string) { return { text: await this.alerts.buildDailySummaryText(days ? Number(days) : 2) }; }
}
@Module({ imports: [ScheduleModule.forRoot()], controllers: [AlertsController], providers: [AlertsService] })
export class AlertsModule {}

