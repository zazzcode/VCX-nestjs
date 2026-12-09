import { Body, Controller, Post } from '@nestjs/common';
import { UserId } from '@vcx/internal-auth';
import { IsString, MaxLength } from 'class-validator';
import { AlertsImportService } from './alerts-import.service.js';

export class ImportBody {
  @IsString()
  @MaxLength(100_000)
  json: string;
}

@Controller('internal/alerts')
export class AlertsImportController {
  constructor(private readonly imports: AlertsImportService) {}

  @Post('import')
  import(@UserId() caller: string, @Body() body: ImportBody) {
    return this.imports.fromContent(caller, body.json);
  }
}
