import { Body, Controller, Post } from '@nestjs/common';
import { UserId } from '@vcx/internal-auth';
import { IsString, MaxLength } from 'class-validator';
import { AlertsImportService } from './alerts-import.service.js';

export class ImportUrlBody {
  @IsString()
  @MaxLength(2000)
  url: string;
}

@Controller('internal/alerts')
export class AlertsImportUrlController {
  constructor(private readonly imports: AlertsImportService) {}

  @Post('import-url')
  importUrl(@UserId() caller: string, @Body() body: ImportUrlBody) {
    return this.imports.fromUrl(caller, body.url);
  }
}
