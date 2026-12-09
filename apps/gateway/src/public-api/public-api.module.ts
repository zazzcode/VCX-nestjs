import { Module } from '@nestjs/common';
import { MarketsModule } from '../markets/markets.module.js';
import { OpenapiModule } from '../openapi/openapi.module.js';
import { PublicDiagnosticsController } from './public-diagnostics.controller.js';
import { PublicStatusController } from './public-status.controller.js';
import { PublicTickerController } from './public-ticker.controller.js';

@Module({
  imports: [MarketsModule, OpenapiModule],
  controllers: [
    PublicTickerController,
    PublicStatusController,
    PublicDiagnosticsController,
  ],
})
export class PublicApiModule {}
