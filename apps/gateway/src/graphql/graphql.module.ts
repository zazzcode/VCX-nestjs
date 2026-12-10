import { Module } from '@nestjs/common';
import {
  ApolloGatewayDriver,
  type ApolloGatewayDriverConfig,
} from '@nestjs/apollo';
import { IntrospectAndCompose } from '@apollo/gateway';
import { GraphQLModule } from '@nestjs/graphql';
import { formatGraphQLError } from '@vcx/graphql';
import { Http2ClientService } from '@vcx/http2';
import { serviceUrl } from '@vcx/config';
import { Environment } from '../config/environment.js';
import { BACKENDS, portOf } from '../config/ports.js';
import { SubgraphDataSource } from './subgraph-data.source.js';

process.env.APOLLO_TELEMETRY_DISABLED = 'true';

function subgraphsOf(environment: Environment) {
  return BACKENDS.map((service) => ({
    name: service,
    url: `${serviceUrl(service, portOf(environment, service))}/graphql`,
  }));
}

@Module({
  imports: [
    GraphQLModule.forRootAsync<ApolloGatewayDriverConfig>({
      driver: ApolloGatewayDriver,
      inject: [Environment, Http2ClientService],
      useFactory: (environment: Environment, http2: Http2ClientService) => {
        const subgraphs = subgraphsOf(environment);
        return {
          server: {
            introspection: true,

            graphiql: true,

            formatError: formatGraphQLError,

            allowBatchedHttpRequests: true,

            includeStacktraceInErrorResponses: true,

            context: (request: { headers: Record<string, string> }) => ({
              headers: request.headers,
            }),
          },
          gateway: {
            supergraphSdl: new IntrospectAndCompose({ subgraphs }),
            buildService: ({ name }) => {
              const subgraph = subgraphs.find(
                (candidate) => candidate.name === name,
              ) as (typeof subgraphs)[number];
              return new SubgraphDataSource(
                subgraph.name,
                subgraph.url,
                http2,
                environment.INTERNAL_SERVICE_TOKEN,
              );
            },
          },
        };
      },
    }),
  ],
})
export class GraphqlModule {}
