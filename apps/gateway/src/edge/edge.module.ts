import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { MaskedExceptionFilter } from './mask-exception.filter.js';

@Module({
  providers: [{ provide: APP_FILTER, useClass: MaskedExceptionFilter }],
})
export class EdgeModule {}
