const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { execFileSync } = require('node:child_process');
const { ConfigService } = require('@nestjs/config');
const webpush = require('web-push');
const { PrismaService } = require('../src/prisma.service');
const { PushService, allowedEndpoint } = require('../src/push.service');
const { PushController } = require('../src/push.controller');
const { ItemsController } = require('../src/items.module');
const { AlertsService } = require('../src/alerts.module');
const { kstDayStart, addDays } = require('../src/date.util');

const dir = mkdtempSync(join(tmpdir(), 'fridge-push-'));
const path = join(dir, 'test.db');
const datasourceUrl = 'file:' + path;
const db = new PrismaService({ datasourceUrl });
const keys = webpush.generateVAPIDKeys();
const push = new PushService(
  db,
  new ConfigService({
    WEB_PUSH_ENABLED: 'true',
    VAPID_PUBLIC_KEY: keys.publicKey,
    VAPID_PRIVATE_KEY: keys.privateKey,
    VAPID_SUBJECT: 'mailto:test@example.org',
  }),
);
const subscriptions = new PushController(db, push);
const alerts = new AlertsService(db, push);
const items = new ItemsController(db, push);
const transport = jest.spyOn(webpush, 'sendNotification').mockResolvedValue({});
const proof = {
  userId: 1,
  endpoint: 'https://fcm.googleapis.com/fcm/send/one',
  auth: 'A'.repeat(22),
};
const register = (changes = {}) =>
  subscriptions.register({ ...proof, p256dh: keys.publicKey, ...changes });
const stored = (days = 0, userId = 1) =>
  db.fridgeItem.create({
    data: { userId, quantity: 3, name: 'Milk', expiryDate: addDays(kstDayStart(), days) },
  });
const request = async () =>
  items.requestConsumption((await stored()).id, { userId: 2, quantity: 2 });

beforeAll(async () => {
  writeFileSync(path, '');
  execFileSync('prisma', ['migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: datasourceUrl },
  });
  for (const id of [1, 2, 3])
    await db.user.create({ data: { id, name: 'user' + id, colorCode: '#333333' } });
}, 30000);
afterEach(async () => {
  jest.useRealTimers();
  push.onModuleDestroy();
  transport.mockClear();
  await db.pushSubscription.deleteMany();
  await db.fridgeItemHistory.deleteMany();
  await db.fridgeItem.deleteMany();
});
afterAll(async () => {
  transport.mockRestore();
  await db.$disconnect();
  rmSync(dir, { recursive: true, force: true });
});

test('disabling push preserves inventory and allows unsubscribe', async () => {
  await register();
  const disabled = new PushService(db, new ConfigService({ WEB_PUSH_ENABLED: 'false' }));
  const controller = new PushController(db, disabled);
  expect(controller.config()).toEqual({ publicKey: null });
  await expect(controller.test(proof)).rejects.toThrow();
  const food = await stored();
  await new ItemsController(db, disabled).discard(food.id, { userId: 2, quantity: 1 });
  await new AlertsService(db, disabled).scheduledSummary();
  expect(transport).not.toHaveBeenCalled();
  await controller.remove(proof);
  expect(await db.pushSubscription.count()).toBe(0);
});
test('only known provider origins can be registered', async () => {
  for (const endpoint of [
    'https://localhost/abc',
    'http://fcm.googleapis.com/test',
    'https://fcm.googleapis.com.fake.org/test',
    'https://fake@fcm.googleapis.com/test',
  ]) {
    expect(allowedEndpoint(endpoint)).toBe(false);
    await expect(register({ endpoint })).rejects.toThrow();
  }
});
test('subscriptions are per device and cannot be claimed by another member', async () => {
  const first = await register();
  expect(await register()).toEqual(first);
  await expect(register({ userId: 2 })).rejects.toThrow();
  await register({ endpoint: proof.endpoint + '2' });
  await subscriptions.remove({ ...proof, userId: 2 });
  expect(await subscriptions.status(proof)).toEqual(first);
  await subscriptions.remove(proof);
  await subscriptions.remove(proof);
  expect(await db.pushSubscription.count()).toBe(1);
});
test('test push requires possession of an active subscription', async () => {
  await register();
  await expect(subscriptions.test({ ...proof, auth: 'B'.repeat(22) })).rejects.toThrow();
  await expect(subscriptions.test({ ...proof, userId: 2 })).rejects.toThrow();
  expect(transport).not.toHaveBeenCalled();
});
test('test push waits 5 seconds, targets one device and never updates summary date', async () => {
  await register();
  await register({ endpoint: proof.endpoint + '2' });
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
  await subscriptions.test(proof);
  await expect(subscriptions.test(proof)).rejects.toThrow();
  await jest.advanceTimersByTimeAsync(4_999);
  expect(transport).not.toHaveBeenCalled();
  const received = new Promise((resolve) =>
    transport.mockImplementationOnce(async () => resolve()),
  );
  await jest.advanceTimersByTimeAsync(1);
  await received;
  expect(transport).toHaveBeenCalledTimes(1);
  expect(transport.mock.calls[0][0].endpoint).toBe(proof.endpoint);
  expect(await db.pushSubscription.count({ where: { lastSummary: null } })).toBe(2);
});
test('removing a pending test subscription prevents delivery even after re-enabling', async () => {
  await register();
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'] });
  await subscriptions.test(proof);
  await subscriptions.remove(proof);
  await register();
  await jest.advanceTimersByTimeAsync(5_000);
  await db.pushSubscription.count();
  expect(transport).not.toHaveBeenCalled();
});
test('KST boundaries, owner-only counts, unresolved requests and daily deduplication', async () => {
  const now = new Date('2026-12-31T02:00:00Z');
  jest.useFakeTimers({ now, doNotFake: ['nextTick', 'setImmediate', 'setTimeout'] });
  for (const days of [-1, 0, 1, 2, 3]) await stored(days);
  expect(await alerts.summaryFor(1, kstDayStart())).toBe('기한 지남 1개 · 곧 만료 3개');
  const pending = await request();
  await items.requestConsumption(pending.itemId, { userId: 3, quantity: 1 });
  await items.reviewConsumptionRequest(pending.id, { userId: 1, approved: false });
  expect(await alerts.summaryFor(2, kstDayStart())).toBe('');
  await register();
  await register({ endpoint: proof.endpoint + '2' });
  await register({ endpoint: proof.endpoint + '3', userId: 2 });
  await alerts.scheduledSummary();
  await alerts.scheduledSummary();
  expect(transport).toHaveBeenCalledTimes(2);
  expect(JSON.parse(transport.mock.calls[0][1]).body).toBe(
    '승인 대기 1건 · 기한 지남 1개 · 곧 만료 4개',
  );
  jest.setSystemTime(addDays(now, 1));
  await alerts.scheduledSummary();
  expect(transport).toHaveBeenCalledTimes(4);
});
test('only the owner receives request, consumption and disposal, with no self notification', async () => {
  await register();
  const sent = [];
  const delivered = new Promise((resolve) =>
    transport.mockImplementation(async (sub, payload) => {
      sent.push(JSON.parse(payload));
      if (sent.length === 3) resolve();
    }),
  );
  const pending = await request();
  await items.reviewConsumptionRequest(pending.id, { userId: 1, approved: true });
  await items.consume(pending.itemId, { userId: 2, quantity: 1 });
  await items.discard(pending.itemId, { userId: 3, quantity: 1 });
  await items.consume(pending.itemId, { userId: 1, quantity: 1 });
  await delivered;
  expect(sent.map((m) => m.target)).toEqual(['approval', 'history', 'history']);
  expect(sent[1].body).toContain('2개 남았어요');
  expect(await alerts.summaryFor(1, kstDayStart())).toBe('');
  transport.mockResolvedValue({});
});
test.each(['reject', 'approve', 'cancel', 'revoke'])(
  'requester sees %s only after a successful change',
  async (kind) => {
    const pending = await request();
    if (kind === 'revoke')
      await items.reviewConsumptionRequest(pending.id, { userId: 1, approved: true });
    await register({ userId: 2 });
    const sent = new Promise((resolve) =>
      transport.mockImplementationOnce(async (_, msg) => resolve(JSON.parse(msg))),
    );
    const change = () =>
      ['cancel', 'revoke'].includes(kind)
        ? items.cancelConsumptionRequest(pending.id, '1')
        : items.reviewConsumptionRequest(pending.id, { userId: 1, approved: kind === 'approve' });
    await change();
    await expect(change()).rejects.toThrow();
    expect(await sent).toMatchObject({ target: 'result', id: pending.id });
    expect(transport).toHaveBeenCalledTimes(1);
  },
);
test.each([404, 410, 429, 500])(
  'provider %i cleans up only expired subscriptions',
  async (status) => {
    await register();
    const sub = await db.pushSubscription.findFirst();
    transport.mockRejectedValueOnce(
      new webpush.WebPushError('failure', status, {}, '', sub.endpoint),
    );
    await push.send(sub, { target: 'settings', tag: 'test', body: 'test' });
    expect(await db.pushSubscription.count()).toBe([404, 410].includes(status) ? 0 : 1);
  },
);
