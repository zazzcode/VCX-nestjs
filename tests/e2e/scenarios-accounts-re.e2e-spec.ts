import { errorCode } from '@vcx/testing';
import { useLab } from './lab.js';
import { gatewayCall, gatewayQuery, tokenOf } from './scenarios.js';

// RE-001 (a backtracking display-name pattern) in its own lab. The exploit
// holds the single accounts event loop for seconds, so it must not share a lab
// with any other scenario: anything queued behind it would inherit that time,
// and on a slow runner the gateway's own upstream timeout would fire. Here the
// counterpart runs first on a free loop, the exploit runs last, and a recovery
// probe waits for the loop before the lab is torn down.
const lab = useLab();

const query = gatewayQuery(lab);
const call = gatewayCall(lab);
const alice = () => tokenOf(lab, 'u-alice');

describe('RE-001 — the display-name pattern backtracks', () => {
  const name = 'A'.repeat(29) + '!';

  // The counterparts run first, on an idle event loop: once the exploit below
  // has run, the accounts process is still backtracking, and anything queued
  // behind it inherits that time. These two refuse the same name in one linear
  // pass, so on a free loop they answer in milliseconds.
  test('RE-001: the counterparts refuse the same name in milliseconds, through the gateway', async () => {
    const before = performance.now();
    const typed = await query(
      'mutation ($input: UpdateProfileInput!) { updateProfile(input: $input) { id } }',
      { token: alice(), variables: { input: { displayName: name } } },
    );
    expect(errorCode(typed)).toBe('BAD_USER_INPUT');
    expect(performance.now() - before).toBeLessThan(1_000);

    const putBefore = performance.now();
    const put = await call('/api/v1/profile', {
      method: 'PUT',
      token: alice(),
      body: { displayName: name },
    });
    expect(put.status).toBe(400);
    expect(performance.now() - putBefore).toBeLessThan(1_000);
  });

  test('RE-001: updateDisplayName holds the event loop for seconds, through the gateway', async () => {
    const before = performance.now();
    const answer = await query(
      'mutation ($name: String!) { updateDisplayName(name: $name) { id } }',
      { token: alice(), variables: { name } },
    );
    const elapsed = performance.now() - before;

    // The gain is the time the caller held the single event loop: seconds for
    // one request. On a slow enough machine the backtracking outlasts the
    // gateway's own upstream timeout, and the service is reported unavailable
    // — the denial of service made plain. Either way the caller spent seconds.
    expect(elapsed).toBeGreaterThanOrEqual(1_000);
    expect(['BAD_USER_INPUT', 'SERVICE_UNAVAILABLE']).toContain(
      errorCode(answer),
    );

    // Wait for the loop to come back before the lab is torn down: this query
    // queues behind whatever backtracking is still running and resolves once
    // the accounts process is answering again.
    await query('{ me { id } }', { token: alice() }).catch(() => undefined);
  });
});
