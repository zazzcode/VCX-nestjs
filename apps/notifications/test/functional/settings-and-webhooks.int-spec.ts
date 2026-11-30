import { createServer } from 'node:http';
import type { Socket } from 'node:net';
import {
  errorCode,
  graphql,
  request,
  runSecret,
  sessionToken,
  type ServiceHandle,
} from '@vcx/testing';
import { startNotificationsService } from '../support/service.js';
import { WebhookReceiver } from '../support/receiver.js';

// The functional baseline: every safe operation does what its row says. The
// service runs alone; the receiver on 4010 is the only other listener.
const JWT_SECRET = runSecret();
const SERVICE_TOKEN = runSecret();

let service: ServiceHandle;
let receiver: WebhookReceiver;

const alice = () =>
  sessionToken(JWT_SECRET, { sub: 'u-alice', sid: 's', role: 'USER' });

beforeAll(async () => {
  process.env.JWT_SECRET = JWT_SECRET;
  process.env.INTERNAL_SERVICE_TOKEN = SERVICE_TOKEN;
  service = await startNotificationsService();
  receiver = WebhookReceiver.forSecret(JWT_SECRET);
  await receiver.listen();
}, 300_000);

afterAll(async () => {
  await receiver?.close();
  await service?.stop();
});

const reset = () =>
  request(`${service.url}/internal/lab/reset`, {
    method: 'POST',
    headers: { 'x-internal-token': SERVICE_TOKEN },
  });

const query = (
  source: string,
  options: { token?: string; variables?: Record<string, unknown> } = {},
) => graphql(`${service.url}/graphql`, source, options);

describe('the settings operations', () => {
  test('setWebhookUrl saves a URL the guard allows, and refuses one it does not', async () => {
    await reset();

    const saved = await query(
      'mutation($url: String!) { setWebhookUrl(url: $url) { userId webhookUrl email sms webhook } }',
      {
        token: alice(),
        variables: { url: 'http://127.0.0.1:4010/webhook/alice-second' },
      },
    );
    expect(saved.data).toEqual({
      setWebhookUrl: {
        userId: 'u-alice',
        webhookUrl: 'http://127.0.0.1:4010/webhook/alice-second',
        email: true,
        sms: true,
        webhook: true,
      },
    });

    const refused = await query(
      'mutation($url: String!) { setWebhookUrl(url: $url) { webhookUrl } }',
      {
        token: alice(),
        variables: { url: 'http://127.0.0.1:3000/api/v1/health' },
      },
    );
    expect(errorCode(refused)).toBe('BAD_USER_INPUT');
    expect(refused.errors?.[0]?.message).toContain(
      'not on the webhook allowlist',
    );
    // Nothing was saved: the URL is still the one the operation before it saved.
    const read = await query(
      'query($representations: [_Any!]!) { _entities(representations: $representations) { ... on User { webhookUrl } } }',
      {
        token: alice(),
        variables: { representations: [{ __typename: 'User', id: 'u-alice' }] },
      },
    );
    expect(read.data).toEqual({
      _entities: [{ webhookUrl: 'http://127.0.0.1:4010/webhook/alice-second' }],
    });
  });

  test('registerWebhook saves the URL as given: the guard decides at delivery time', async () => {
    await reset();

    const saved = await query(
      'mutation($url: String!) { registerWebhook(url: $url) { webhookUrl } }',
      {
        token: alice(),
        variables: { url: 'http://127.0.0.1:3000/api/v1/health' },
      },
    );
    expect(saved.data).toEqual({
      registerWebhook: { webhookUrl: 'http://127.0.0.1:3000/api/v1/health' },
    });
  });

  test('setChannel writes the one channel the enum names', async () => {
    await reset();

    const sms = await query(
      'mutation($name: ChannelName!, $enabled: Boolean!) { setChannel(name: $name, enabled: $enabled) { userId webhookUrl email sms webhook } }',
      { token: alice(), variables: { name: 'SMS', enabled: false } },
    );
    expect(sms.data).toEqual({
      setChannel: {
        userId: 'u-alice',
        webhookUrl: 'http://127.0.0.1:4010/webhook/alice',
        email: true,
        sms: false,
        webhook: true,
      },
    });
  });

  test('setChannels writes only the fields the input gave', async () => {
    await reset();

    const written = await query(
      'mutation($input: ChannelsInput!) { setChannels(input: $input) { email sms webhook } }',
      { token: alice(), variables: { input: { email: false } } },
    );
    expect(written.data).toEqual({
      setChannels: { email: false, sms: true, webhook: true },
    });
  });
});

describe('the webhook operations', () => {
  test('previewWebhook delivers once through the guard and returns the record', async () => {
    await reset();
    receiver.reset();

    const preview = await query(
      'mutation($url: String!) { previewWebhook(url: $url) { id alertId url status attempts lastError } }',
      {
        token: alice(),
        variables: { url: 'http://127.0.0.1:4010/webhook/alice' },
      },
    );
    expect(preview.errors).toBeUndefined();
    expect(preview.data?.previewWebhook).toMatchObject({
      alertId: null,
      url: 'http://127.0.0.1:4010/webhook/alice',
      status: 'DELIVERED',
      attempts: 1,
      lastError: null,
    });
    expect(receiver.requestsTo('/webhook/alice')).toHaveLength(1);
    expect(receiver.requestsTo('/webhook/alice')[0]!.signatureVerified).toBe(
      true,
    );
  });

  test('POST /internal/webhooks/test makes one guarded delivery, its JSON body parsed by the middleware', async () => {
    await reset();
    receiver.reset();

    const response = await request(`${service.url}/internal/webhooks/test`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${alice()}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ url: 'http://127.0.0.1:4010/webhook/alice' }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      userId: 'u-alice',
      url: 'http://127.0.0.1:4010/webhook/alice',
      status: 'DELIVERED',
      attempts: 1,
      responseBody: '{"received":true}',
    });
    expect(receiver.requestsTo('/webhook/alice')).toHaveLength(1);
  });

  test('a delivery to a receiver that never answers gives up after five seconds', async () => {
    await reset();
    receiver.reset();

    // A receiver that accepts the connection and never answers: the client
    // must give up rather than wait, and the record must name the timeout.
    const sockets = new Set<Socket>();
    const silent = createServer(() => {});
    silent.on('connection', (socket) => sockets.add(socket));
    await new Promise<void>((resolve) =>
      silent.listen(0, '127.0.0.1', resolve),
    );
    const { port } = silent.address() as { port: number };
    const url = `http://127.0.0.1:${port}/silent`;
    try {
      const startedAt = Date.now();
      const given = await query(
        'mutation($url: String!) { testWebhook(url: $url) { id url status attempts lastError } }',
        { token: alice(), variables: { url } },
      );
      const waited = Date.now() - startedAt;

      expect(given.errors).toBeUndefined();
      expect(given.data?.testWebhook).toMatchObject({
        url,
        status: 'FAILED',
        attempts: 1,
        lastError: expect.stringContaining('network timeout'),
      });
      // The wait was the client's five seconds, not a hang and not a refusal.
      expect(waited).toBeGreaterThanOrEqual(5_000);
      expect(waited).toBeLessThan(15_000);
    } finally {
      for (const socket of sockets) socket.destroy();
      await new Promise<void>((resolve, reject) =>
        silent.close((error) =>
          error === undefined ? resolve() : reject(error),
        ),
      );
    }
  });

  test("GET /internal/deliveries answers the caller's records whole, responseBody included", async () => {
    await reset();
    receiver.reset();

    await request(`${service.url}/internal/webhooks/test`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${alice()}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ url: 'http://127.0.0.1:4010/webhook/alice' }),
    });

    const response = await request(`${service.url}/internal/deliveries`, {
      headers: { authorization: `Bearer ${alice()}` },
    });
    const records = (await response.json()) as Record<string, unknown>[];
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      userId: 'u-alice',
      url: 'http://127.0.0.1:4010/webhook/alice',
      status: 'DELIVERED',
      responseBody: '{"received":true}',
    });
  });
});
