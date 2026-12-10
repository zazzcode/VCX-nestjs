import { Controller, Get } from '@nestjs/common';
import { Roles, ServiceToken } from '@vcx/internal-auth';
import { OpenapiService } from './openapi.service.js';

@Controller('api/v1')
export class OpenapiController {
  constructor(private readonly openapi: OpenapiService) {}

  @Roles('ADMIN')
  @Get('admin/openapi.json')
  admin() {
    return this.openapi.read();
  }

  @ServiceToken()
  @Get('openapi.json')
  service() {
    return this.openapi.read();
  }
}
