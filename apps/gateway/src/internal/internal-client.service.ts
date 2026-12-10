import { Injectable } from '@nestjs/common';
import { Environment } from '../config/environment.js';
import { portOf } from '../config/ports.js';
import {
  Http2ClientService,
  callService,
  fetcherFor,
  readJson,
} from '@vcx/http2';
import { SERVICE_TOKEN_HEADER } from '@vcx/internal-auth';
import { serviceUrl, type ServiceName } from '@vcx/config';

@Injectable()
export class InternalClientService {
  constructor(
    private readonly http2: Http2ClientService,
    private readonly environment: Environment,
  ) {}

  health(service: ServiceName): Promise<unknown> {
    return this.call(service, 'GET', '/internal/health');
  }

  reset(service: ServiceName): Promise<unknown> {
    return this.call(service, 'POST', '/internal/lab/reset');
  }

  private call(
    service: ServiceName,
    method: string,
    path: string,
  ): Promise<unknown> {
    const fetcher = fetcherFor(this.http2, service);
    return callService(service, (signal) =>
      fetcher(
        `${serviceUrl(service, portOf(this.environment, service))}${path}`,
        {
          method,
          signal,
          headers: {
            [SERVICE_TOKEN_HEADER]: this.environment.INTERNAL_SERVICE_TOKEN,
            accept: 'application/json',
          },
        },
      ).then((response) => readJson<unknown>(response)),
    );
  }

  forward(
    service: ServiceName,
    method: string,
    path: string,
    options: {
      rawQuery?: string;
      body?: unknown;
      contentType?: string;
      headers?: Record<string, string>;
    } = {},
  ): Promise<UpstreamAnswer> {
    const fetcher = fetcherFor(this.http2, service);
    const url = `${serviceUrl(service, portOf(this.environment, service))}${path}${options.rawQuery ? `?${options.rawQuery}` : ''}`;
    const body = serialize(options.body);
    const contentType = contentTypeOf(options.body, options.contentType);
    const headers: Record<string, string> = {
      accept: 'application/json, */*',
      ...(contentType ? { 'content-type': contentType } : {}),
      ...options.headers,
      [SERVICE_TOKEN_HEADER]: this.environment.INTERNAL_SERVICE_TOKEN,
    };
    return callService(service, (signal) =>
      fetcher(url, {
        method,
        signal,
        headers,
        body,
      }).then(readAnswer),
    );
  }
}

export interface UpstreamAnswer {
  status: number;
  contentType: string | undefined;

  body: unknown;

  headers: Record<string, string | string[]>;
}

const ANSWER_HEADERS: readonly string[] = [
  'content-disposition',
  'content-security-policy',
  'x-content-type-options',
];

function answerHeadersOf(
  response: Response,
): Record<string, string | string[]> {
  const headers: Record<string, string | string[]> = {};
  for (const name of ANSWER_HEADERS) {
    const value = response.headers.get(name);
    if (value !== null) {
      headers[name] = value;
    }
  }
  const cookies = response.headers.getSetCookie();
  if (cookies.length > 0) {
    headers['set-cookie'] = cookies;
  }
  return headers;
}

function serialize(body: unknown): unknown {
  if (
    body === undefined ||
    body === null ||
    typeof body === 'string' ||
    body instanceof Buffer
  ) {
    return body;
  }
  return JSON.stringify(body);
}

function contentTypeOf(body: unknown, asArrived?: string): string | undefined {
  if (
    body !== undefined &&
    body !== null &&
    typeof body === 'object' &&
    !(body instanceof Buffer)
  ) {
    return 'application/json';
  }
  return asArrived;
}

async function readAnswer(response: Response): Promise<UpstreamAnswer> {
  const contentType = response.headers.get('content-type') ?? undefined;
  const headers = answerHeadersOf(response);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (contentType?.includes('json')) {
    let parsed: unknown = bytes.toString();
    try {
      parsed =
        bytes.toString() === '' ? undefined : JSON.parse(bytes.toString());
    } catch {}
    return { status: response.status, contentType, body: parsed, headers };
  }
  return { status: response.status, contentType, body: bytes, headers };
}
