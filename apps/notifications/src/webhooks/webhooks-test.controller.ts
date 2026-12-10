import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { UserId } from '@vcx/internal-auth';
import { IsString, MaxLength } from 'class-validator';
import { DeliveryService } from './delivery.service.js';

export class WebhookTestBody {
  @IsString()
  @MaxLength(2000)
  url: string;
}

@Controller('internal/webhooks')
export class WebhooksTestController {
  constructor(private readonly deliveries: DeliveryService) {}

  @Post('test')
  @HttpCode(200)
  test(
    @UserId() caller: string,
    @Body() body: WebhookTestBody,
  ): ReturnType<DeliveryService['deliverTo']> {
    return this.deliveries.deliverTo(
      { alertId: null, userId: caller, url: body.url },
      { event: 'webhook-test', url: body.url },
    );
  }
}
