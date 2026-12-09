import { Module } from '@nestjs/common';
import { Environment } from '../config/environment.js';
import { OutboundGuardService } from './outbound-guard.service.js';

@Module({
  providers: [
    {
      provide: OutboundGuardService,
      useFactory: (environment: Environment) =>
        new OutboundGuardService(environment.webhookOrigins),
      inject: [Environment],
    },
  ],
  exports: [OutboundGuardService],
})
export class OutboundGuardModule {}
