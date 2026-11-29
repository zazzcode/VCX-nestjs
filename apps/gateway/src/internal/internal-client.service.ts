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

/**
 * The gateway's way to a backend service's `/internal/*`: always on the
 * system's behalf, so always with the service token, and always over the
 * transport the service speaks. This is the only client for another service
 * in the lab: a backend service has none (ADR-010).
 */
@Injectable()
export class InternalClientService {
  constructor(
    private readonly http2: Http2ClientService,
    private readonly environment: Environment,
  ) {}

  /** What a service says about itself and its store. */
  health(service: ServiceName): Promise<unknown> {
    return this.call(service, 'GET', '/internal/health');
  }

  /** Asks a service to return its store to the fake data. */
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

  /**
   * Carries a request to a service's `/internal/*` path as it arrived: the
   * method, the path, the query as written, the body as written, and the
   * headers that identify the caller. The service token travels with it, and
   * the service's status, content type and body come back for the edge to
   * return.
   */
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

/** A service's answer, as the edge returns it. */
export interface UpstreamAnswer {
  status: number;
  contentType: string | undefined;
  /** Parsed for a JSON answer, the bytes as they came for any other. */
  body: unknown;
  /** The headers of the answer the caller needs to read it as the service wrote it. */
  headers: Record<string, string | string[]>;
}

/**
 * The headers of a service's answer that cross back to the caller: how to
 * save it, how to render it, and the cookies the service set. Every other
 * header is the edge's own.
 */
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

/** A body as the transport takes it: text and bytes as they are, anything else as JSON. */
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

/**
 * The content type the crossing carries: a body that leaves as JSON is
 * declared as the JSON it is, whatever content type the caller's own request
 * had. The caller's type crosses for a body that crosses as it arrived.
 */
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
    } catch {
      // Not JSON after all: the bytes cross as they came.
    }
    return { status: response.status, contentType, body: parsed, headers };
  }
  return { status: response.status, contentType, body: bytes, headers };
}
