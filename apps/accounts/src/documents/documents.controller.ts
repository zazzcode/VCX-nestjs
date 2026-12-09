import {
  Controller,
  Get,
  Param,
  Post,
  Req,
  Res,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { CurrentUser, type TokenPayload } from '@vcx/internal-auth';
import { toStored, type StoredDocument } from './documents.service.js';
import { DocumentsService } from './documents.service.js';

@Controller('internal/documents')
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Post()
  async upload(
    @CurrentUser() caller: TokenPayload,
    @Req() request: FastifyRequest,
  ): Promise<StoredDocument> {
    const file = await readUpload(request);
    return this.documents.store(caller.sub, file.filename, file.contents, {
      checkSignature: false,
    });
  }

  @Post('checked')
  async uploadChecked(
    @CurrentUser() caller: TokenPayload,
    @Req() request: FastifyRequest,
  ): Promise<StoredDocument> {
    const file = await readUpload(request);
    return this.documents.store(caller.sub, file.filename, file.contents, {
      checkSignature: true,
    });
  }

  @Get()
  async list(@CurrentUser() caller: TokenPayload): Promise<StoredDocument[]> {
    return (await this.documents.ofUser(caller.sub)).map(toStored);
  }

  @Get(':id')
  async one(
    @CurrentUser() caller: TokenPayload,
    @Param('id') id: string,
  ): Promise<StoredDocument> {
    return toStored(await this.documents.ownDocument(caller.sub, id));
  }

  @Get('by-name/:name')
  async byName(
    @CurrentUser() caller: TokenPayload,
    @Param('name') name: string,
    @Res() reply: FastifyReply,
  ) {
    const found = await this.documents.contentsByName(caller.sub, name);
    if (found === null) {
      reply.code(404).send({ message: 'No such document' });
      return;
    }
    reply
      .header('content-type', found.record.mimeType)
      .header('content-disposition', 'attachment')
      .header('x-content-type-options', 'nosniff')
      .send(found.contents);
  }

  @Get(':id/view')
  async view(
    @CurrentUser() caller: TokenPayload,
    @Param('id') id: string,
    @Res() reply: FastifyReply,
  ) {
    const record = await this.documents.ownDocument(caller.sub, id);
    const contents = await this.documents.contentsOf(record);
    reply
      .header('content-type', record.mimeType)
      .header('content-disposition', 'attachment')
      .header('x-content-type-options', 'nosniff')
      .send(contents);
  }

  @Get(':id/image')
  async image(
    @CurrentUser() caller: TokenPayload,
    @Param('id') id: string,
    @Res() reply: FastifyReply,
  ) {
    const record = await this.documents.ownDocument(caller.sub, id);
    if (!record.mimeType.startsWith('image/')) {
      throw new UnsupportedMediaTypeException('That document is not an image');
    }
    const contents = await this.documents.contentsOf(record);
    reply
      .header('content-type', record.mimeType)
      .header('x-content-type-options', 'nosniff')
      .send(contents);
  }
}

async function readUpload(
  request: FastifyRequest,
): Promise<{ filename: string; contents: Buffer }> {
  const file = await request.file();
  if (file === undefined) {
    throw new UnsupportedMediaTypeException(
      'An upload is multipart with one file',
    );
  }
  const contents = await file.toBuffer();
  return { filename: file.filename, contents };
}
