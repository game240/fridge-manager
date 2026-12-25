import { Body, Controller, HttpCode, HttpStatus, Module, Post } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';
import { ConfigService } from '@nestjs/config';
import { Public } from './public.decorator';

class VerifyCodeDto { @IsString() @MinLength(1) code!: string; }
@Controller('auth')
class AuthController {
  constructor(private readonly config: ConfigService) {}
  @Public()
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  verify(@Body() body: VerifyCodeDto) { return { valid: body.code === this.config.get<string>('ACCESS_CODE', 'change-me') }; }
}
@Module({ controllers: [AuthController] })
export class AuthModule {}

