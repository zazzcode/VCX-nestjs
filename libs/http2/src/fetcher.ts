import type { ServiceName } from '@vcx/config';
import { services } from '@vcx/config';
import type { Http2ClientService } from './http2-client.service.js';
import type { Fetcher } from './http2-client.service.js';

export function fetcherFor(
  client: Http2ClientService,
  service: ServiceName,
): Fetcher {
  if (services[service].transport === 'http2') {
    return (url, init) => client.fetch(url, init);
  }
  return (url, init) => fetch(url, init as RequestInit);
}
