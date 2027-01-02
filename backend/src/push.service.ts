import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PushSubscription } from '@prisma/client';
import webpush from 'web-push';
import { PrismaService } from './prisma.service';

export type PushMessage = {
  target: 'approval' | 'result' | 'history' | 'dashboard' | 'settings';
  id?: number;
  tag: string;
  body: string;
};

export function allowedEndpoint(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return (
      url.protocol === 'https:' &&
      !url.port &&
      !url.username &&
      !url.password &&
      !url.hash &&
      url.pathname.length > 1 &&
      url.href === endpoint &&
      /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)?push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(
        url.hostname,
      )
    );
  } catch {
    return false;
  }
}

@Injectable()
export class PushService implements OnModuleDestroy {
  private readonly log = new Logger(PushService.name);
  private readonly timers = new Map<string, NodeJS.Timeout>();
  readonly publicKey: string | null = null;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    if (config.get('WEB_PUSH_ENABLED') !== 'true') return;
    try {
      const publicKey = config.getOrThrow<string>('VAPID_PUBLIC_KEY');
      webpush.setVapidDetails(
        config.getOrThrow('VAPID_SUBJECT'),
        publicKey,
        config.getOrThrow('VAPID_PRIVATE_KEY'),
      );
      this.publicKey = publicKey;
    } catch {
      this.log.warn('Invalid VAPID configuration. Push disabled.');
    }
  }

  onModuleDestroy() {
    for (const timer of this.timers.values()) clearTimeout(timer);
    this.timers.clear();
  }

  scheduleTest(id: string) {
    if (this.timers.has(id)) return false;
    const timer = setTimeout(async () => {
      try {
        const sub = await this.prisma.pushSubscription.findUnique({ where: { id } });
        if (sub)
          await this.send(sub, {
            target: 'settings',
            tag: 'test',
            body: '테스트 알림이 도착했어요.',
          });
      } catch {
        this.log.warn('Test push failed');
      } finally {
        this.timers.delete(id);
      }
    }, 5_000);
    this.timers.set(id, timer);
    return true;
  }

  notify(userId: number, actorId: number, message: PushMessage) {
    if (!this.publicKey || userId === actorId) return;
    // Never couple a committed inventory change to the availability of a push provider.
    void this.prisma.pushSubscription
      .findMany({ where: { userId } })
      .then((rows) => Promise.all(rows.map((row) => this.send(row, message))))
      .catch(() => this.log.warn('Push delivery failed'));
  }

  async send(sub: PushSubscription, message: PushMessage) {
    if (!this.publicKey || !allowedEndpoint(sub.endpoint)) return;
    const { endpoint, auth, p256dh, id } = sub;
    try {
      await webpush.sendNotification(
        { endpoint, keys: { auth, p256dh } },
        JSON.stringify({ ...message, version: 1, connection: id }),
        { TTL: message.target === 'settings' ? 60 : 10800, timeout: 8000 },
      );
      this.log.log('Push accepted');
    } catch (error) {
      const status = error instanceof webpush.WebPushError ? error.statusCode : undefined;
      if (status === 404 || status === 410) {
        await this.prisma.pushSubscription.deleteMany({ where: { id } });
        this.log.log('Expired subscription removed');
      } else {
        this.log.warn('Push failed (' + (status ?? 'transport') + ')');
      }
    }
  }
}
