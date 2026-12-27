import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const names = ['준혁', '온유', '재현', '준상', '준기', '현우', '진서', '효정'];
  const users = [];
  for (const [index, name] of names.entries()) users.push(await prisma.user.upsert({ where: { name }, update: {}, create: { name, colorCode: ['#2563EB', '#DB2777', '#059669', '#D97706'][index % 4] } }));
  await prisma.fridgeItem.deleteMany();
  await prisma.fridgeItem.createMany({ data: [{ name: '우유', zone: 'FRIDGE', quantity: 1, expiryDate: new Date(Date.now() + 86400000), userId: users[0].id }, { name: '두부', zone: 'FREEZER', quantity: 2, isShared: true, expiryDate: new Date(Date.now() + 2 * 86400000), userId: users[1].id }] });
}
main().finally(() => prisma.$disconnect());

