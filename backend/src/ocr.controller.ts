import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Body, Controller, Post } from '@nestjs/common';
import { Type } from 'class-transformer';
import { OcrService } from './ocr.service';

class OcrLineDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  text!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  score?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4)
  box?: number[][];
}

class ParseExpiryDto {
  @IsArray()
  @ArrayMaxSize(80)
  @ValidateNested({ each: true })
  @Type(() => OcrLineDto)
  lines!: OcrLineDto[];

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  today!: string;

  @IsIn(['Asia/Seoul'])
  timezone!: 'Asia/Seoul';
}

@Controller('ocr/expiry')
export class OcrController {
  constructor(private readonly ocrService: OcrService) {}

  @Post('parse')
  parseExpiry(@Body() body: ParseExpiryDto) {
    return this.ocrService.parseExpiry(body);
  }
}
