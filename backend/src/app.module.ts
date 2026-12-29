import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { PrismaModule } from './prisma.module';
import { AuthModule } from './auth.module';
import { UsersModule } from './users.module';
import { ItemsModule } from './items.module';
import { AlertsModule } from './alerts.module';
import { OcrModule } from './ocr.module';
import { Public } from './public.decorator';
import { Controller, Get } from '@nestjs/common';
@Controller('health')
class HealthController {
  @Public() @Get() check() {
    return { status: 'ok' };
  }
}
const environment = process.env.NODE_ENV === 'production' ? 'production' : 'development';
const backendRoot = join(__dirname, '../..');
const projectRoot = join(backendRoot, '..');
const environmentFiles = [
  join(backendRoot, '.env'),
  join(projectRoot, `.env.${environment}`),
  join(projectRoot, '.env'),
];

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: environmentFiles }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '../../../frontend/dist'),
      exclude: ['/api*'],
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    ItemsModule,
    AlertsModule,
    OcrModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
