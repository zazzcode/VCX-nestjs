import {
  Global,
  Module,
  ValidationPipe,
  type DynamicModule,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_PIPE } from '@nestjs/core';
import type { ClassConstructor } from 'class-transformer';
import { validateEnvironment } from './environment.js';

@Global()
@Module({})
export class EnvironmentModule {
  static forRoot<T extends object>(
    Environment: ClassConstructor<T>,
  ): DynamicModule {
    return {
      module: EnvironmentModule,
      imports: [ConfigModule.forRoot({ isGlobal: true })],
      providers: [
        {
          provide: Environment,

          useFactory: () => validateEnvironment(Environment),
        },

        {
          provide: APP_PIPE,
          useFactory: () =>
            new ValidationPipe({
              whitelist: true,
              forbidNonWhitelisted: true,
              transform: true,
            }),
        },
      ],
      exports: [Environment],
    };
  }
}
