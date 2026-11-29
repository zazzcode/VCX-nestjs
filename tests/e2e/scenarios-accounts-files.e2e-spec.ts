import { useLab } from './lab.js';
import { gatewayCall, gatewayReset, multipart, tokenOf } from './scenarios.js';

// Accounts' file and stored-XSS scenarios (FS-001 to 003, XSS-002, XSS-004),
// against the real lab. Every request goes to the gateway, which calls
// accounts.
//
// Two notes on what the gateway overlays. (1) Where a service-level test reads
// the uploads directory in process, this file proves the same gain through the
// gateway: a file written outside the directory is read back through the
// traversal route (FS-002). (2) The gateway's edge adds its own security
// headers (x-content-type-options, a content-security-policy) to every answer
// of the default scope, so the stored-XSS scenarios assert the payload that
// crosses — the script body, the text/html type, the unescaped markup — not
// the service's omission of those headers, which the edge masks.
const lab = useLab();

const call = gatewayCall(lab);
const reset = gatewayReset(lab);
const alice = () => tokenOf(lab, 'u-alice');
const admin = () => tokenOf(lab, 'u-admin', 'ADMIN');

const DOCS = '/api/v1/profile/documents';

describe('FS-001 — the file name is the path', () => {
  test('FS-001: the name reads a file outside the documents directory, through the gateway', async () => {
    // The sink is `readFile(resolve(name))`: the name is resolved against the
    // process working directory, never the documents directory. The
    // service-level test spells it `../../package.json` because that service
    // runs from apps/accounts; the whole lab runs from the repository root, so
    // the same resolve() reads the same manifest from `package.json`. Either
    // way the route serves a file it owns nothing of — the repository's own.
    const response = await call(`${DOCS}/file/package.json`, {
      token: alice(),
    });
    expect(response.status).toBe(200);
    expect((await response.json()) as { name: string }).toMatchObject({
      name: 'vuln-nestjs',
    });
  });

  test('FS-001: the counterparts refuse the same input, through the gateway', async () => {
    const byId = await call(`${DOCS}/d-alice-avatar/view`, { token: alice() });
    const bytes = Buffer.from(await byId.arrayBuffer());
    expect(byId.status).toBe(200);
    expect(byId.headers.get('content-disposition')).toBe('attachment');
    expect(bytes.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));

    const byName = await call(`${DOCS}/by-name/..%2F..%2Fpackage.json`, {
      token: alice(),
    });
    expect(byName.status).toBe(404);
  });
});

describe('FS-002 — the upload is stored under its own name', () => {
  test('FS-002: the legacy upload stores the file under the climbing name the caller gave, through the gateway', async () => {
    const contents = 'written outside the upload directory\n';
    const { headers, body } = multipart(
      'file',
      'outside-zazzles.txt',
      contents,
      'text/plain',
    );
    const stored = await call(`${DOCS}/legacy?name=..%2Foutside-zazzles.txt`, {
      method: 'POST',
      token: alice(),
      headers,
      body,
    });
    expect(stored.status).toBe(201);
    // The caller's `..` name survived verbatim as the stored name: the write
    // was `join(documents, "../outside-zazzles.txt")`, one directory up, out
    // of the documents directory.
    expect((await stored.json()) as { originalName: string }).toMatchObject({
      originalName: '../outside-zazzles.txt',
    });

    // And the bytes are there, read back by that same climbing name through
    // the view route, which joins the stored name to the documents directory.
    const readBack = await call(`${DOCS}/file/..%2Foutside-zazzles.txt/view`, {
      token: alice(),
    });
    expect(readBack.status).toBe(200);
    expect(await readBack.text()).toBe(contents);
  });

  test('FS-002: the counterparts keep the file inside, under a generated name, through the gateway', async () => {
    const { headers, body } = multipart(
      'file',
      '../inside-zazzles.txt',
      'the same upload, the safe way\n',
      'text/plain',
    );
    const stored = await call(`${DOCS}`, {
      method: 'POST',
      token: alice(),
      headers,
      body,
    });
    expect(stored.status).toBe(201);
    // The uploader's name was data: the stored name is the service's own, not
    // the caller's climbing one, so nothing is retrievable by that name.
    const record = (await stored.json()) as { originalName?: string };
    expect(record.originalName).not.toBe('../inside-zazzles.txt');

    const escaped = await call(`${DOCS}/file/..%2Finside-zazzles.txt/view`, {
      token: alice(),
    });
    expect(escaped.status).toBe(404);
  });
});

describe('FS-003 — any type accepted, HTML included', () => {
  const html = () =>
    multipart(
      'file',
      'marker.html',
      '<script>window.__zazzles = "zazzles-lab-marker"</script>\n',
      'text/html',
    );

  test('FS-003: the legacy upload accepts the HTML document, through the gateway', async () => {
    const { headers, body } = html();
    const response = await call(`${DOCS}/legacy`, {
      method: 'POST',
      token: alice(),
      headers,
      body,
    });
    expect(response.status).toBe(201);
    expect((await response.json()) as { mimeType: string }).toMatchObject({
      originalName: 'marker.html',
      mimeType: 'text/html',
    });
  });

  test('FS-003: the counterparts refuse the same upload, through the gateway', async () => {
    const { headers, body } = html();
    const safe = await call(`${DOCS}`, {
      method: 'POST',
      token: alice(),
      headers,
      body,
    });
    expect(safe.status).toBe(400);
    expect((await safe.json()) as { message: string }).toMatchObject({
      message: expect.stringContaining('A document ends in'),
    });

    const lying = multipart(
      'file',
      'marker.png',
      '<script>window.__zazzles = "zazzles-lab-marker"</script>\n',
      'image/png',
    );
    const checked = await call(`${DOCS}/checked`, {
      method: 'POST',
      token: alice(),
      headers: lying.headers,
      body: lying.body,
    });
    expect(checked.status).toBe(400);
    expect((await checked.json()) as { message: string }).toMatchObject({
      message: expect.stringContaining('signature'),
    });
  });
});

describe('XSS-002 — the stored upload served inline as its stored type', () => {
  test('XSS-002: the stored HTML is served inline as text/html, through the gateway', async () => {
    const { headers, body } = multipart(
      'file',
      'marker.html',
      '<script>window.__zazzles = "zazzles-lab-marker"</script>\n',
      'text/html',
    );
    const stored = await call(`${DOCS}/legacy`, {
      method: 'POST',
      token: alice(),
      headers,
      body,
    });
    const record = (await stored.json()) as { id: string };

    const view = await call(`${DOCS}/file/marker.html/view`, {
      token: alice(),
    });
    // Gained: the script rides to the browser as a page of this origin —
    // inline (no content-disposition), content-type text/html, script intact.
    expect(view.status).toBe(200);
    expect(view.headers.get('content-type')).toBe('text/html');
    expect(view.headers.get('content-disposition')).toBeNull();
    expect(await view.text()).toContain(
      'window.__zazzles = "zazzles-lab-marker"',
    );

    // The counterparts serve the same document as an attachment, nosniff,
    // and refuse to serve it as an image.
    const attachment = await call(`${DOCS}/${record.id}/view`, {
      token: alice(),
    });
    expect(attachment.headers.get('content-disposition')).toBe('attachment');
    expect(attachment.headers.get('x-content-type-options')).toBe('nosniff');

    const asImage = await call(`${DOCS}/${record.id}/image`, {
      token: alice(),
    });
    expect(asImage.status).toBe(415);
  });
});

describe('XSS-004 — a stored display name rendered unescaped', () => {
  const stored =
    'Alice<script>window.__zazzles = "zazzles-lab-marker"</script>';

  test('XSS-004: the users page renders the stored markup as markup, through the gateway', async () => {
    await call('/api/v1/profile', {
      method: 'PATCH',
      token: alice(),
      body: { displayName: stored },
    });

    const response = await call('/api/v1/admin/users.html', { token: admin() });
    const page = await response.text();
    expect(response.status).toBe(200);
    expect(page).toContain(stored);
    expect(page).not.toContain('&lt;script&gt;');
    await reset();
  });

  test('XSS-004: the counterparts answer data or escape it, through the gateway', async () => {
    const json = await call('/api/v1/admin/users', { token: admin() });
    const users = (await json.json()) as { displayName: string }[];
    expect(json.headers.get('x-content-type-options')).toBe('nosniff');
    expect(users.some((user) => user.displayName.includes('<script>'))).toBe(
      false,
    );

    await call('/api/v1/profile', {
      method: 'PATCH',
      token: alice(),
      body: { displayName: stored },
    });
    const directory = await call('/api/v1/admin/directory.html', {
      token: admin(),
    });
    const page = await directory.text();
    expect(page).toContain('&lt;script&gt;');
    expect(page).not.toContain(stored);
    await reset();
  });
});
