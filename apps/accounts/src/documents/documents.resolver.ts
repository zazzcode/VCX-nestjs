import { Field, ID, Int, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { DateTimeScalar } from '@vcx/graphql';
import { CurrentUser, type TokenPayload } from '@vcx/internal-auth';
import { toStored, type StoredDocument } from './documents.service.js';
import { DocumentsService } from './documents.service.js';

@ObjectType()
export class DocumentType {
  @Field(() => ID)
  id!: string;

  @Field()
  originalName!: string;

  @Field()
  mimeType!: string;

  @Field(() => Int)
  size!: number;

  @Field(() => DateTimeScalar)
  createdAt!: Date;
}

@Resolver()
export class DocumentsResolver {
  constructor(private readonly documents: DocumentsService) {}

  @Query(() => [DocumentType], { name: 'documents' })
  async ofCaller(
    @CurrentUser() caller: TokenPayload,
  ): Promise<StoredDocument[]> {
    return (await this.documents.ofUser(caller.sub)).map(toStored);
  }
}
