import { Module } from '@nestjs/common';
import { DocumentsRepository } from './documents.repository.js';
import { DocumentsService } from './documents.service.js';
import { DocumentsController } from './documents.controller.js';
import { DocumentsResolver } from './documents.resolver.js';
import { UploadsStore } from './uploads.store.js';

@Module({
  providers: [
    DocumentsRepository,
    DocumentsService,
    UploadsStore,
    DocumentsResolver,
  ],
  controllers: [DocumentsController],
  exports: [DocumentsRepository, DocumentsService, UploadsStore],
})
export class DocumentsModule {}
