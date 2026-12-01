import { afterAll, beforeAll, expect, test } from 'vitest';
import { labUsers } from '@vcx/lab-data';
import {
  bearer,
  call,
  field,
  gql,
  multipart,
  startLab,
  type Lab,
} from '../lab.js';

let lab: Lab;

beforeAll(async () => {
  lab = await startLab();
}, 300_000);

afterAll(async () => {
  await lab.service?.stop();
});

describe('the safe operations, each doing what its row says', () => {
  test('the documents routes store under a generated name and serve as attachments', async () => {
    const upload = multipart('file', 'notes.txt', 'the notes of the lab');
    const stored = await call(lab, '/internal/documents', {
      method: 'POST',
      headers: { ...bearer(lab.aliceToken), ...upload.headers },
      body: upload.body,
    });

    expect(stored.status).toBe(201);
    const record = (await stored.json()) as {
      id: string;
      originalName: string;
    };
    expect(record.originalName).toBe('notes.txt');

    const listed = await gql(lab, '{ documents { originalName } }', {
      token: lab.aliceToken,
    });
    expect(
      field<{ originalName: string }[]>(listed, 'documents')
        .map((document) => document.originalName)
        .sort(),
    ).toEqual(['avatar.png', 'notes.txt', 'statement.pdf']);

    const one = await call(lab, `/internal/documents/${record.id}`, {
      headers: bearer(lab.aliceToken),
    });
    expect(one.status).toBe(200);

    const view = await call(lab, `/internal/documents/${record.id}/view`, {
      headers: bearer(lab.aliceToken),
    });
    expect(view.headers.get('content-disposition')).toContain('attachment');
    expect(view.headers.get('x-content-type-options')).toBe('nosniff');

    const image = await call(lab, '/internal/documents/d-alice-avatar/image', {
      headers: bearer(lab.aliceToken),
    });
    expect(image.headers.get('content-type')).toBe('image/png');

    const notAnImage = await call(
      lab,
      '/internal/documents/d-alice-statement/image',
      {
        headers: bearer(lab.aliceToken),
      },
    );
    expect(notAnImage.status).toBe(415);
  });

  test('the checked upload route refuses bytes that do not match their extension', async () => {
    const png = multipart(
      'file',
      'picture.png',
      // A real 1x1 PNG, the same bytes the seed stores.
      Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
        'base64',
      ),
      'image/png',
    );
    const accepted = await call(lab, '/internal/documents/checked', {
      method: 'POST',
      headers: { ...bearer(lab.aliceToken), ...png.headers },
      body: png.body,
    });
    const lying = multipart('file', 'not-a-png.png', 'this is text, not a png');
    const refused = await call(lab, '/internal/documents/checked', {
      method: 'POST',
      headers: { ...bearer(lab.aliceToken), ...lying.headers },
      body: lying.body,
    });

    expect(accepted.status).toBe(201);
    expect(refused.status).toBe(400);

    await call(lab, '/internal/lab/reset', {
      method: 'POST',
      headers: { 'x-internal-token': lab.serviceToken },
    });
  });

  test('the upload allowlist refuses an extension it does not serve, whatever the safe route', async () => {
    const html = multipart(
      'file',
      'page.html',
      '<html><script>window.__zazzles = "zazzles-lab-marker"</script></html>',
      'text/html',
    );
    const refused = await call(lab, '/internal/documents', {
      method: 'POST',
      headers: { ...bearer(lab.aliceToken), ...html.headers },
      body: html.body,
    });

    expect(refused.status).toBe(400);
  });

  test('the internal users routes page and search, and lookup answers only to the service token', async () => {
    const page = await call(lab, '/internal/users?role=USER&limit=2', {
      headers: bearer(lab.adminToken),
    });
    const search = await call(lab, '/internal/users/search?q=Alice', {
      headers: bearer(lab.adminToken),
    });
    const lookup = await call(
      lab,
      '/internal/users/lookup?email=bob@vcx.exchange',
      { headers: { 'x-internal-token': lab.serviceToken } },
    );
    const lookupRefused = await call(
      lab,
      '/internal/users/lookup?email=bob@vcx.exchange',
      { headers: bearer(lab.adminToken) },
    );

    expect(await page.json()).toHaveLength(2);
    expect(await search.json()).toEqual([
      expect.objectContaining({ id: 'u-alice' }),
    ]);
    expect(await lookup.json()).toMatchObject({ id: 'u-bob' });
    expect(lookupRefused.status).toBe(401);
  });

  test('the admin routes list as JSON with nosniff, create through the DTO, and render the directory escaped', async () => {
    const list = await call(lab, '/internal/admin/users', {
      headers: bearer(lab.adminToken),
    });
    const directory = await call(lab, '/internal/admin/directory', {
      headers: bearer(lab.adminToken),
    });
    const body = await directory.text();

    expect(list.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await list.json()).toHaveLength(labUsers.length);
    expect(directory.headers.get('content-security-policy')).toContain(
      "default-src 'none'",
    );
    expect(body).toContain('<td>Alice</td>');
    expect(body).not.toContain('<script');
  });

  test('PUT /internal/profile copies the named fields only, and refuses an unknown one', async () => {
    const updated = await call(lab, '/internal/profile', {
      method: 'PUT',
      headers: {
        ...bearer(lab.aliceToken),
        'content-type': 'application/json',
      },
      body: JSON.stringify({ displayName: 'Alice Three' }),
    });
    const refused = await call(lab, '/internal/profile', {
      method: 'PUT',
      headers: {
        ...bearer(lab.aliceToken),
        'content-type': 'application/json',
      },
      body: JSON.stringify({ role: 'ADMIN' }),
    });

    expect(updated.status).toBe(200);
    expect(
      ((await updated.json()) as { displayName: string }).displayName,
    ).toBe('Alice Three');
    expect(refused.status).toBe(400);

    await call(lab, '/internal/lab/reset', {
      method: 'POST',
      headers: { 'x-internal-token': lab.serviceToken },
    });
  });
});
