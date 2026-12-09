import { RemoteGraphQLDataSource } from '@apollo/gateway';
import type { ServiceName } from '@vcx/config';
import { Http2ClientService, callService, fetcherFor } from '@vcx/http2';
import { SERVICE_TOKEN_HEADER } from '@vcx/internal-auth';

type WillSendRequest = NonNullable<RemoteGraphQLDataSource['willSendRequest']>;

const FORWARDED_HEADERS: readonly string[] = ['authorization', 'cookie'];

export class SubgraphDataSource extends RemoteGraphQLDataSource {
  private readonly internalToken: string;

  constructor(
    service: ServiceName,
    url: string,
    client: Http2ClientService,
    internalToken: string,
  ) {
    const fetcher = fetcherFor(client, service);
    super({
      url,
      fetcher: (requestUrl, init) =>
        callService(service, (signal) =>
          fetcher(requestUrl, { ...init, signal }),
        ),
    });
    this.internalToken = internalToken;
  }

  willSendRequest({ request, context }: Parameters<WillSendRequest>[0]): void {
    if (!request.http) {
      return;
    }
    const headers = (
      context as
        { headers?: Record<string, string | string[] | undefined> } | undefined
    )?.headers;
    for (const name of FORWARDED_HEADERS) {
      const value = headers?.[name];
      if (typeof value === 'string') {
        request.http.headers.set(name, value);
      }
    }
    request.http.headers.set(SERVICE_TOKEN_HEADER, this.internalToken);
  }
}
