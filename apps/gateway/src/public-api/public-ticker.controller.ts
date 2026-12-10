import { Controller, Get } from '@nestjs/common';
import { Public } from '@vcx/internal-auth';
import { TickerService } from '../markets/ticker.service.js';

@Controller('api/v1/public')
export class PublicTickerController {
  constructor(private readonly ticker: TickerService) {}

  @Public()
  @Get('ticker')
  tickerPage() {
    return this.ticker.ticker();
  }
}
