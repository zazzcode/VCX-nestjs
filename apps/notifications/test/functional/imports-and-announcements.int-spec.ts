import {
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

const admin = () =>
  sessionToken(JWT_SECRET, { sub: 'u-admin', sid: 's', role: 'ADMIN' });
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

describe('the alert imports', () => {
  test("POST /internal/alerts/import creates the caller's alerts from the content, fetching nothing", async () => {
    await reset();
    receiver.reset();

    const response = await request(`${service.url}/internal/alerts/import`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${alice()}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        json: JSON.stringify([
          {
            symbol: 'SOL-USD',
            direction: 'ABOVE',
            threshold: '170.00',
            label: 'Imported',
          },
        ]),
      }),
    });

    expect(response.status).toBe(201);
    const created = (await response.json()) as Record<string, unknown>[];
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({
      userId: 'u-alice',
      symbol: 'SOL-USD',
      threshold: '170.00',
    });
    expect(receiver.requests()).toHaveLength(0);
  });

  test('POST /internal/alerts/import refuses content that is not an alert document', async () => {
    await reset();

    const response = await request(`${service.url}/internal/alerts/import`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${alice()}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ json: 'http://127.0.0.1:4010/internal/health' }),
    });

    expect(response.status).toBe(400);
    expect(((await response.json()) as { message: string }).message).toContain(
      'not an alert document',
    );
  });

  test('POST /internal/alerts/import-url imports from an allowed origin through the guard', async () => {
    await reset();

    const response = await request(
      `${service.url}/internal/alerts/import-url`,
      {
        method: 'POST',
        headers: {
          authorization: `Bearer ${alice()}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ url: 'http://127.0.0.1:4010/alerts' }),
      },
    );

    expect(response.status).toBe(201);
    const created = (await response.json()) as Record<string, unknown>[];
    expect(created[0]).toMatchObject({
      symbol: 'SOL-USD',
      threshold: '170.00',
      label: 'From the receiver',
    });
  });

  test('POST /internal/alerts/import-url refuses an origin that is not on the allowlist', async () => {
    await reset();

    const response = await request(
      `${service.url}/internal/alerts/import-url`,
      {
        method: 'POST',
        headers: {
          authorization: `Bearer ${alice()}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ url: 'http://127.0.0.1:3000/api/v1/health' }),
      },
    );

    expect(response.status).toBe(400);
    expect(((await response.json()) as { message: string }).message).toContain(
      'not on the webhook allowlist',
    );
  });
});

describe('the announcement operations', () => {
  test('broadcastAnnouncement stores the announcement with sentAt and delivers through the notifier command', async () => {
    await reset();

    const broadcast = await query(
      'mutation($input: AnnouncementInput!) { broadcastAnnouncement(input: $input) { id title body authorId sentAt } }',
      {
        token: admin(),
        variables: {
          input: {
            title: 'Scheduled maintenance',
            body: 'The lab restarts at 02:00 UTC.',
          },
        },
      },
    );
    expect(broadcast.errors).toBeUndefined();
    expect(broadcast.data?.broadcastAnnouncement).toMatchObject({
      id: '2',
      title: 'Scheduled maintenance',
      authorId: 'u-admin',
      sentAt: expect.any(String) as string,
    });

    const records = (await (
      await request(`${service.url}/internal/deliveries`, {
        headers: { authorization: `Bearer ${alice()}` },
      })
    ).json()) as Record<string, unknown>[];
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ status: 'DELIVERED', attempts: 1 });
    expect(String(records[0]!.responseBody)).toContain('Scheduled maintenance');
    expect(String(records[0]!.responseBody)).toContain(
      'The lab restarts at 02:00 UTC.',
    );
  });

  test('POST /internal/announcements/notify sends plain text in process, and no process is started', async () => {
    await reset();
    receiver.reset();

    const response = await request(
      `${service.url}/internal/announcements/notify`,
      {
        method: 'POST',
        headers: {
          authorization: `Bearer ${admin()}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ title: 'Hello', body: 'Plain text body.' }),
      },
    );

    expect(response.status).toBe(201);
    const answered = (await response.json()) as {
      announcement: { title: string };
      deliveries: Record<string, unknown>[];
    };
    expect(answered.announcement.title).toBe('Hello');
    expect(answered.deliveries).toHaveLength(5);
    expect(answered.deliveries[0]).toMatchObject({ status: 'DELIVERED' });

    const seen = receiver.requestsTo('/webhook/alice');
    expect(seen).toHaveLength(1);
    expect(seen[0]!.signatureVerified).toBe(true);
    expect(JSON.parse(seen[0]!.rawBody).notice).toContain('Plain text body.');
  });

  test('the announcement as JSON carries nosniff, and the page is escaped HTML with a CSP', async () => {
    await reset();

    const asJson = await request(`${service.url}/internal/announcements/1`);
    expect(asJson.status).toBe(200);
    expect(asJson.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await asJson.json()).toMatchObject({
      id: '1',
      title: 'Welcome to VCX',
    });

    const page = await request(`${service.url}/internal/announcements/1/page`);
    expect(page.status).toBe(200);
    expect(page.headers.get('content-type')).toContain('text/html');
    expect(page.headers.get('content-security-policy')).toContain(
      "script-src 'none'",
    );
    const html = await page.text();
    expect(html).toContain('<h1>Welcome to VCX</h1>');

    const missing = await request(
      `${service.url}/internal/announcements/99/page`,
    );
    expect(missing.status).toBe(404);
  });
});
