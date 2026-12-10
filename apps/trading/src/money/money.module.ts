import { Module } from '@nestjs/common';
import { ConvertExactResolver } from './convert-exact.resolver.js';
import { ConvertResolver } from './convert.resolver.js';

@Module({
  providers: [ConvertResolver, ConvertExactResolver],
})
export class MoneyModule {}
