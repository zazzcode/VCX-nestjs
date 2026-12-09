import type { ApolloServerPlugin } from '@apollo/server';
import { BREAK, GraphQLError, visit, type DocumentNode } from 'graphql';
import { SERVICE_TOKEN_HEADER, sameSecret } from '@vcx/internal-auth';

const FEDERATION_QUERIES: readonly string[] = ['_entities', '_service'];

function asksForAFederationQuery(document: DocumentNode): boolean {
  let asked = false;
  visit(document, {
    Field(field) {
      if (FEDERATION_QUERIES.includes(field.name.value)) {
        asked = true;
        return BREAK;
      }
      return undefined;
    },
  });
  return asked;
}

export function federationQueriesNeedTheToken(
  service: string,
  expectedToken: string,
): ApolloServerPlugin {
  return {
    async requestDidStart() {
      return {
        async didResolveOperation({ request, document }) {
          if (!asksForAFederationQuery(document)) {
            return;
          }
          const given = request.http?.headers.get(SERVICE_TOKEN_HEADER);
          if (given !== undefined && sameSecret(given, expectedToken)) {
            return;
          }
          throw new GraphQLError(
            `${service} answers its federation queries to the gateway only`,
            { extensions: { code: 'FORBIDDEN', http: { status: 403 } } },
          );
        },
      };
    },
  };
}
