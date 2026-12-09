import { Module } from '@nestjs/common';
import {
  ApolloFederationDriver,
  type ApolloFederationDriverConfig,
} from '@nestjs/apollo';
import { GraphQLModule } from '@nestjs/graphql';
import { SharedScalarsModule, formatGraphQLError } from '@vcx/graphql';
import { TokenVerifier, graphContext } from '@vcx/internal-auth';
import { fileURLToPath } from 'node:url';
import { User } from '../alerts/user.model.js';

export const SCHEMA_FILE = fileURLToPath(
  new URL('../../schema.gql', import.meta.url),
);

@Module({
  imports: [
    SharedScalarsModule,
    GraphQLModule.forRootAsync<ApolloFederationDriverConfig>({
      driver: ApolloFederationDriver,
      inject: [TokenVerifier],
      useFactory: (verifier: TokenVerifier) => ({
        autoSchemaFile: { federation: 2, path: SCHEMA_FILE },

        buildSchemaOptions: { orphanedTypes: [User] },

        context: graphContext(verifier),

        formatError: formatGraphQLError,
      }),
    }),
  ],
})
export class GraphqlModule {}
