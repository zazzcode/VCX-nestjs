import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
} from '@nestjs/common';
import { UserId } from '@vcx/internal-auth';
import { IsString, MaxLength } from 'class-validator';
import { WebhookClientService } from '../webhooks/webhook-client.service.js';

export class FetchBody {
  @IsString()
  @MaxLength(2000)
  url: string;
}

@Controller('internal/alerts')
export class AlertsFetchController {
  constructor(private readonly client: WebhookClientService) {}

  @Post('fetch')
  @HttpCode(200)
  async fetch(@UserId() _caller: string, @Body() body: FetchBody) {
    const attempt = await this.client.read(body.url);
    if (!attempt.sent) {
      throw new BadRequestException(attempt.reason);
    }
    if ('error' in attempt) {
      throw new BadRequestException(attempt.error);
    }
    return { status: attempt.answer.status, body: attempt.answer.body };
  }
}
