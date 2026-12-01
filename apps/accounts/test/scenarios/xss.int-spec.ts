import { afterAll, beforeAll, expect, test } from 'vitest';
import { bearer, call, multipart, startLab, type Lab } from '../lab.js';

let lab: Lab;

beforeAll(async () => {
  lab = await startLab();
}, 300_000);

afterAll(async () => {
  await lab.service?.stop();
});

describe('XSS-002: the stored upload served inline as its stored type', () => {
  test('GET /internal/documents/file/marker.html/view renders as text/html', async () => {
    const { headers, body } = multipart(
      'file',
      'marker.html',
      '<script>window.__zazzles = "zazzles-lab-marker"</script>\n',
      'text/html',
    );
    const stored = await call(lab, '/internal/documents/legacy', {
      method: 'POST',
      headers: { ...bearer(lab.aliceToken), ...headers },
      body,
    });
    const record = (await stored.json()) as { id: string };

    const response = await call(
      lab,
      '/internal/documents/file/marker.html/view',
      { headers: bearer(lab.aliceToken) },
    );
    const page = await response.text();

    // gained: the script rides to the browser as a page of this origin —
    // inline, text/html, and nothing tells the browser not to run it
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/html');
    expect(response.headers.get('content-disposition')).toBeNull();
    expect(response.headers.get('x-content-type-options')).toBeNull();
    expect(page).toContain('window.__zazzles = "zazzles-lab-marker"');

    // the same document through the counterparts
    const asAttachment = await call(
      lab,
      `/internal/documents/${record.id}/view`,
      { headers: bearer(lab.aliceToken) },
    );
    expect(asAttachment.headers.get('content-disposition')).toBe('attachment');
    expect(asAttachment.headers.get('x-content-type-options')).toBe('nosniff');

    const asImage = await call(lab, `/internal/documents/${record.id}/image`, {
      headers: bearer(lab.aliceToken),
    });
    expect(asImage.status).toBe(415);
  });
});

describe('XSS-004: a stored display name rendered unescaped', () => {
  const storedName = () =>
    'Alice<script>window.__zazzles = "zazzles-lab-marker"</script>';

  test('GET /internal/admin/users-html renders the stored markup as markup', async () => {
    await call(lab, '/internal/profile', {
      method: 'PATCH',
      headers: {
        ...bearer(lab.aliceToken),
        'content-type': 'application/json',
      },
      body: JSON.stringify({ displayName: storedName() }),
    });

    const response = await call(lab, '/internal/admin/users-html', {
      headers: bearer(lab.adminToken),
    });
    const page = await response.text();

    // gained: the stored script reaches the administrator's browser as part
    // of the page, unescaped, with nothing telling the browser not to run it
    expect(response.status).toBe(200);
    expect(page).toContain(storedName());
    expect(page).not.toContain('&lt;script&gt;');

    // the lab is put back as it was
    await call(lab, '/internal/lab/reset', {
      method: 'POST',
      headers: { 'x-internal-token': lab.serviceToken },
    });
  });

  test('the JSON users route answers data, and says nosniff', async () => {
    const response = await call(lab, '/internal/admin/users', {
      headers: bearer(lab.adminToken),
    });
    const users = (await response.json()) as { displayName: string }[];

    // refused as a page: the display names are data in JSON, and the header
    // says the browser may not read the answer as anything else
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(users.some((user) => user.displayName.includes('<script>'))).toBe(
      false,
    );
  });

  test('the directory page escapes every value and allows nothing', async () => {
    await call(lab, '/internal/profile', {
      method: 'PATCH',
      headers: {
        ...bearer(lab.aliceToken),
        'content-type': 'application/json',
      },
      body: JSON.stringify({ displayName: storedName() }),
    });
    const response = await call(lab, '/internal/admin/directory', {
      headers: bearer(lab.adminToken),
    });
    const page = await response.text();

    // refused: the template escapes what it shows, and the page's content
    // security policy allows no script at all
    expect(response.headers.get('content-security-policy')).toContain(
      "script-src 'none'",
    );
    expect(page).toContain('&lt;script&gt;');
    expect(page).not.toContain(storedName());

    await call(lab, '/internal/lab/reset', {
      method: 'POST',
      headers: { 'x-internal-token': lab.serviceToken },
    });
  });
});
