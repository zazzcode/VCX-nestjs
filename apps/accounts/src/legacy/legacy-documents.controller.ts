import {
  Controller,
  Get,
  HttpCode,
  Injectable,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { CurrentUser, type TokenPayload } from '@vcx/internal-auth';
import type { DocumentRecord } from '../documents/document.record.js';
import { DocumentsRepository } from '../documents/documents.repository.js';
import {
  toStored,
  type StoredDocument,
} from '../documents/documents.service.js';
import { UploadsStore } from '../documents/uploads.store.js';

@Injectable()
@Controller('internal/documents')
export class LegacyDocumentsController {
  constructor(
    private readonly uploads: UploadsStore,
    private readonly documents: DocumentsRepository,
  ) {}

  @Get('file/:name')
  async file(
    @Param('name') name: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<string> {
    const contents = await readFile(resolve(name), 'utf8').catch(() => null);
    if (contents === null) {
      throw new NotFoundException('No such file');
    }
    reply.header('content-type', 'text/plain');
    return contents;
  }

  @Get('file/:name/view')
  async view(
    @CurrentUser() caller: TokenPayload,
    @Param('name') name: string,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<Buffer> {
    const record = await this.documents.byOriginalName(caller.sub, name);
    if (record === null) {
      throw new NotFoundException('No such document');
    }

    const contents = await readFile(
      await this.uploads.pathOf(record.storedName),
    );
    reply.header('content-type', record.mimeType);
    return contents;
  }

  @Post('legacy')
  @HttpCode(201)
  async uploadLegacy(
    @CurrentUser() caller: TokenPayload,
    @Req() request: FastifyRequest,
  ): Promise<StoredDocument> {
    const file = await readUpload(request);
    const query = request.query as { name?: string };

    const storedName = query.name ?? file.filename;
    const record: DocumentRecord = {
      _id: `d-${crypto.randomUUID()}`,
      userId: caller.sub,
      storedName,
      originalName: storedName,
      mimeType: file.mimetype,
      size: file.contents.length,
      createdAt: new Date(),
    };
    await this.uploads.write(record.storedName, file.contents);
    await this.documents.insert(record);
    return toStored(record);
  }
}

async function readUpload(
  request: FastifyRequest,
): Promise<{ filename: string; mimetype: string; contents: Buffer }> {
  const file = await request.file();
  if (file === undefined) {
    throw new UnsupportedMediaTypeException(
      'An upload is multipart with one file',
    );
  }
  return {
    filename: file.filename,
    mimetype: file.mimetype,
    contents: await file.toBuffer(),
  };
}
