import { Controller, Get } from '@nestjs/common';
import { UserId } from '@vcx/internal-auth';
import { DeliveriesRepository } from './deliveries.repository.js';

@Controller('internal/deliveries')
export class DeliveriesController {
  constructor(private readonly deliveries: DeliveriesRepository) {}

  @Get()
  of(@UserId() caller: string): Promise<unknown[]> {
    return this.deliveries.findByUserId(caller);
  }
}
