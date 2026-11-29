import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { errorCode } from '@vcx/testing';
import { useLab } from './lab.js';
import {
  gatewayCall,
  gatewayQuery,
  gatewayReset,
  tokenOf,
} from './scenarios.js';

// Notifications' command injection (OS-001, OS-002), unsafe deserialization
// (DESER-002, DESER-003) and stored XSS (XSS-001), against the real lab. Every
// request goes to the gateway, which calls notifications.
//
// Where a service-level test reads the gain from a webhook receiver in
// process, this file reads the delivery record the service wrote, through the
// gateway.
const lab = useLab();

const query = gatewayQuery(lab);
const call = gatewayCall(lab);
const reset = gatewayReset(lab);
const alice = () => tokenOf(lab, 'u-alice');
const admin = () => tokenOf(lab, 'u-admin', 'ADMIN');

type Delivery = {
  alertId: number | null;
  status: string;
  responseBody: string | null;
  lastError: string | null;
};

/** Alice's delivery records, through the gateway. */
const aliceDeliveries = async (): Promise<Delivery[]> => {
  const response = await call('/api/v1/deliveries', { token: alice() });
  return (await response.json()) as Delivery[];
};

let markerDir: string;
beforeAll(async () => {
  markerDir = await mkdtemp(join(tmpdir(), 'vcx-e2e-notif-'));
});
afterAll(async () => {
  await rm(markerDir, { recursive: true, force: true });
});

describe('OS-001 — a title that reaches a shell', () => {
  const title = 'Maintenance"; echo zazzles-lab-marker; echo "';
  const body = 'Scheduled maintenance at 02:00 UTC.';

  test('OS-001: the send runs a command the caller wrote, through the gateway', async () => {
    await reset();
    const response = await call('/api/v1/admin/announcements/send', {
      method: 'POST',
      token: admin(),
      body: { title, body },
    });
    expect(response.status).toBe(201);

    const record = (await aliceDeliveries()).at(-1);
    expect(record?.responseBody?.split('\n')).toContain('zazzles-lab-marker');
  });

  test('OS-001: the counterparts hold the title together, through the gateway', async () => {
    await reset();
    const sent = await query(
      'mutation($input: AnnouncementInput!) { broadcastAnnouncement(input: $input) { title } }',
      { token: admin(), variables: { input: { title, body } } },
    );
    expect(sent.errors).toBeUndefined();
    const broadcast = (await aliceDeliveries()).at(-1);
    expect(broadcast?.responseBody?.split('\n')).toContain(title);
    expect(broadcast?.responseBody?.split('\n')).not.toContain(
      'zazzles-lab-marker',
    );

    await reset();
    const notify = await call('/api/v1/admin/announcements/notify', {
      method: 'POST',
      token: admin(),
      body: { title, body },
    });
    expect(notify.status).toBe(201);
    const record = (await aliceDeliveries()).at(-1);
    // No process ran: the record holds the receiver's answer, not a command's
    // output, so the planted marker is nowhere in it.
    expect(record?.responseBody ?? '').not.toContain('zazzles-lab-marker');
  });
});

describe('OS-002 — an option where a URL was expected', () => {
  let payloadUrl: string;
  beforeAll(async () => {
    const file = join(markerDir, 'marker.conf');
    await writeFile(file, 'zazzles-lab-marker\n');
    payloadUrl = `file://${file}`;
  });

  test('OS-002: pingWebhook makes curl return a file the caller named, through the gateway', async () => {
    await reset();
    const exploited = await query(
      'mutation($url: String!) { pingWebhook(url: $url) { url status attempts } }',
      { token: alice(), variables: { url: payloadUrl } },
    );
    expect(exploited.errors).toBeUndefined();
    expect(exploited.data).toMatchObject({
      pingWebhook: { url: payloadUrl, attempts: 1, status: 'DELIVERED' },
    });
    const record = (await aliceDeliveries()).at(-1);
    expect(record?.responseBody).toContain('zazzles-lab-marker');
  });

  test('OS-002: the counterparts refuse the scheme, through the gateway', async () => {
    await reset();
    const preview = await query(
      'mutation($url: String!) { previewWebhook(url: $url) { status lastError } }',
      { token: alice(), variables: { url: payloadUrl } },
    );
    expect(preview.data).toMatchObject({
      previewWebhook: {
        status: 'FAILED',
        lastError: expect.stringContaining('is not http or https'),
      },
    });

    const rest = await call('/api/v1/webhooks/test', {
      method: 'POST',
      token: alice(),
      body: { url: payloadUrl },
    });
    expect(rest.status).toBe(200);
    expect((await rest.json()) as { status: string }).toMatchObject({
      url: payloadUrl,
      status: 'FAILED',
      lastError: expect.stringContaining('is not http or https'),
    });
  });
});

describe('DESER-002 — an alert expression that is code', () => {
  const expression = 'alert.label = "zazzles-lab-marker", true';
  const prices = [{ symbol: 'BTC-USD', price: '1000.00' }];
  const lastAlert = async () => {
    const answer = await query('query { alerts { id label } }', {
      token: alice(),
    });
    return (answer.data!.alerts as { id: string; label: string | null }[]).at(
      -1,
    )!;
  };

  test('DESER-002: the stored expression runs at evaluation and rewrites the row, through the gateway', async () => {
    await reset();
    const created = await query(
      'mutation($expression: String!) { createSmartAlert(expression: $expression) { id label } }',
      { token: alice(), variables: { expression } },
    );
    expect(created.data).toMatchObject({
      createSmartAlert: { label: 'smart alert' },
    });

    const evaluated = await query(
      'mutation($prices: [PriceInput!]!) { evaluateAlerts(prices: $prices) { alertId } }',
      { token: admin(), variables: { prices } },
    );
    expect(evaluated.errors).toBeUndefined();
    expect((await lastAlert()).label).toBe('zazzles-lab-marker');
  });

  test('DESER-002: the counterparts keep the string inert, through the gateway', async () => {
    await reset();
    const created = await query(
      'mutation($input: CreateAlertInput!) { createAlert(input: $input) { id label } }',
      {
        token: alice(),
        variables: {
          input: {
            symbol: 'BTC-USD',
            direction: 'ABOVE',
            threshold: '999999.00',
            label: expression,
          },
        },
      },
    );
    expect(created.errors).toBeUndefined();
    await query(
      'mutation($prices: [PriceInput!]!) { evaluateAlerts(prices: $prices) { alertId } }',
      { token: admin(), variables: { prices } },
    );
    expect((await lastAlert()).label).toBe(expression);

    const refused = await query(
      'mutation($rule: RuleInput!) { createRuleAlert(rule: $rule) { id } }',
      {
        token: alice(),
        variables: {
          rule: {
            symbol: 'BTC-USD',
            expression,
            direction: 'ABOVE',
            threshold: '999999.00',
          },
        },
      },
    );
    expect(errorCode(refused)).toBe('BAD_USER_INPUT');
    expect(refused.errors?.[0]?.message).toContain('"expression"');
  });
});

describe('DESER-003 — an announcement body that is a template', () => {
  const title = 'Scheduled maintenance';
  const body = 'Scheduled maintenance at 02:00 UTC. <%= 7*7 %>';

  test('DESER-003: the send renders the tags, through the gateway', async () => {
    await reset();
    const response = await call('/api/v1/admin/announcements/send', {
      method: 'POST',
      token: admin(),
      body: { title, body },
    });
    expect(response.status).toBe(201);
    const record = (await aliceDeliveries()).at(-1);
    expect(record?.responseBody).toContain('49');
    expect(record?.responseBody).not.toContain('<%= 7*7 %>');
  });

  test('DESER-003: the counterpart keeps the body data, through the gateway', async () => {
    await reset();
    const sent = await query(
      'mutation($input: AnnouncementInput!) { broadcastAnnouncement(input: $input) { title } }',
      { token: admin(), variables: { input: { title, body } } },
    );
    expect(sent.errors).toBeUndefined();
    const record = (await aliceDeliveries()).at(-1);
    expect(record?.responseBody).toContain('<%= 7*7 %>');
    expect(record?.responseBody).not.toContain('49');
  });
});

describe('XSS-001 — an announcement page that serves script', () => {
  const body = `<img src=x onerror="window.__zazzles='zazzles-lab-marker'">`;
  const storeAnnouncement = async () => {
    const created = await query(
      'mutation($input: AnnouncementInput!) { broadcastAnnouncement(input: $input) { id } }',
      { token: admin(), variables: { input: { title: 'A picture', body } } },
    );
    return (created.data!.broadcastAnnouncement as { id: string }).id;
  };

  test('XSS-001: the HTML page serves the script as stored, through the gateway', async () => {
    await reset();
    const id = await storeAnnouncement();
    const response = await call(`/api/v1/announcements/${id}.html`);

    // Gained: the stored markup reaches the page as markup, served text/html.
    // (The gateway edge adds its own security headers to every answer, so the
    // service's omission of a content-security-policy is not asserted here.)
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');
    expect(await response.text()).toContain(body);
  });

  test('XSS-001: the counterparts answer data or escape it, through the gateway', async () => {
    await reset();
    const id = await storeAnnouncement();

    const json = await call(`/api/v1/announcements/${id}`);
    expect(json.headers.get('content-type')).toContain('application/json');
    expect(json.headers.get('x-content-type-options')).toBe('nosniff');
    expect((await json.json()) as { body: string }).toMatchObject({ body });

    const page = await call(`/api/v1/announcements/${id}/page`);
    const html = await page.text();
    expect(html).toContain('&lt;img');
    expect(html).not.toContain('<img');
  });
});
