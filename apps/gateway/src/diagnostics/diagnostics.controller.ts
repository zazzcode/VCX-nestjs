import { Controller, Get } from '@nestjs/common';
import { Roles } from '@vcx/internal-auth';

const ENVIRONMENT_KEYS: readonly string[] = [
  'NODE_ENV',
  'GATEWAY_PORT',
  'ACCOUNTS_PORT',
  'TRADING_PORT',
  'NOTIFICATIONS_PORT',
];

@Controller('api/v1/admin')
export class DiagnosticsController {
  @Roles('ADMIN')
  @Get('diagnostics')
  diagnostics() {
    return {
      service: 'gateway',
      node: process.version,
      platform: process.platform,
      versions: { ...process.versions },
      environment: Object.fromEntries(
        ENVIRONMENT_KEYS.map((key) => [key, process.env[key] ?? null]),
      ),
    };
  }
}
