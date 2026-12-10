import { Module } from '@nestjs/common';
import {
  ApolloFederationDriver,
  type ApolloFederationDriverConfig,
} from '@nestjs/apollo';
import { GraphQLModule } from '@nestjs/graphql';
import { SharedScalarsModule, formatGraphQLError } from '@vcx/graphql';
import { TokenVerifier, graphContext } from '@vcx/internal-auth';
import { fileURLToPath } from 'node:url';
import { Environment } from '../config/environment.js';
import { registerGraphEnums } from './enums.js';
import { federationQueriesNeedTheToken } from './federation-queries.plugin.js';

registerGraphEnums();

export const SCHEMA_FILE = fileURLToPath(
  new URL('../../schema.gql', import.meta.url),
);

@Module({
  imports: [
    SharedScalarsModule,
    GraphQLModule.forRootAsync<ApolloFederationDriverConfig>({
      driver: ApolloFederationDriver,
      inject: [TokenVerifier, Environment],
      useFactory: (verifier: TokenVerifier, environment: Environment) => ({
        autoSchemaFile: { federation: 2, path: SCHEMA_FILE },

        context: graphContext(verifier),

        formatError: formatGraphQLError,

        plugins: [
          federationQueriesNeedTheToken(
            'trading',
            environment.INTERNAL_SERVICE_TOKEN,
          ),
        ],
      }),
    }),
  ],
})
export class GraphqlModule {}
