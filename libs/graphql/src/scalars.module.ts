import { Module } from '@nestjs/common';
import { DateTimeScalar, DecimalScalar, JsonScalar } from './scalars.js';

@Module({
  providers: [DecimalScalar, DateTimeScalar, JsonScalar],
})
export class SharedScalarsModule {}
