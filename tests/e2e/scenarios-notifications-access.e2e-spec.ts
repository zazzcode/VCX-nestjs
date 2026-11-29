import { errorCode } from '@vcx/testing';
import { useLab } from './lab.js';
import {
  gatewayQuery,
  gatewayReset,
  printedContains,
  tokenOf,
} from './scenarios.js';

// Notifications' log injection (INJECT-002), object-level access (ACCESS-006)
// and prototype pollution (PROTO-003), against the real lab. Every request
// goes to the gateway, which calls notifications.
//
// PROTO-003 runs last: it leaves a value on the prototype of every settings
// row in the notifications process and nothing takes it off, so it comes after
// the others, in this file's own lab. INJECT-002's forged log line is read
// from printed(), the services' captured output through the lab.
const lab = useLab();

const query = gatewayQuery(lab);
const reset = gatewayReset(lab);
const alice = () => tokenOf(lab, 'u-alice');

describe('INJECT-002 — a label that forges a log line', () => {
  const label =
    'BTC above 70k\n[admin] creditWallet u-bob amount=1000.00 status=ok';
  const forgedLine = '[admin] creditWallet u-bob amount=1000.00 status=ok';

  test('INJECT-002: the label forges a second line in the log, through the gateway', async () => {
    await reset();
    const created = await query(
      'mutation($label: String!, $symbol: String!, $direction: AlertDirection!, $threshold: Decimal!) { createLabeledAlert(label: $label, symbol: $symbol, direction: $direction, threshold: $threshold) { id userId label } }',
      {
        token: alice(),
        variables: {
          label,
          symbol: 'BTC-USD',
          direction: 'ABOVE',
          threshold: '70000.00',
        },
      },
    );
    expect(created.errors).toBeUndefined();

    // Gained: the raw newline split the log into two physical lines, the
    // second a forged administrator action, captured from the service output.
    expect(await printedContains(lab, `notifications | ${forgedLine}`)).toBe(
      true,
    );
  });

  test('INJECT-002: the counterpart encodes the label onto one line, through the gateway', async () => {
    await reset();
    const created = await query(
      'mutation($input: CreateAlertInput!) { createAlert(input: $input) { id label } }',
      {
        token: alice(),
        variables: {
          input: {
            symbol: 'BTC-USD',
            direction: 'ABOVE',
            threshold: '70000.00',
            label,
          },
        },
      },
    );
    expect(created.errors).toBeUndefined();
    expect(created.data?.createAlert).toMatchObject({ label });
    // The encoded newline rides as two characters, never its own line.
    expect(await printedContains(lab, '\\n[admin] creditWallet')).toBe(true);
  });
});

describe('ACCESS-006 — another user’s alerts by id', () => {
  const bobsAlert = {
    userId: 'u-bob',
    symbol: 'ETH-USD',
    direction: 'BELOW',
    threshold: '3000.00',
    label: 'Buy the dip',
  };

  test('ACCESS-006: alertsOf answers Bob’s alerts to Alice, through the gateway', async () => {
    await reset();
    const answer = await query(
      'query($userId: ID!) { alertsOf(userId: $userId) { userId symbol direction threshold label } }',
      { token: alice(), variables: { userId: 'u-bob' } },
    );
    expect(answer.errors).toBeUndefined();
    expect(answer.data?.alertsOf).toEqual([expect.objectContaining(bobsAlert)]);
  });

  test('ACCESS-006: the counterparts refuse the same input, through the gateway', async () => {
    const own = await query('{ alerts { userId symbol } }', { token: alice() });
    const list = own.data?.alerts as { userId: string }[];
    expect(list.some((alert) => alert.userId === 'u-bob')).toBe(false);

    const withArg = await query(
      'query($userId: ID!) { alerts(userId: $userId) { id } }',
      { token: alice(), variables: { userId: 'u-bob' } },
    );
    expect(errorCode(withArg)).toBe('GRAPHQL_VALIDATION_FAILED');
    expect(withArg.errors?.[0]?.message).toContain('userId');
    // The third counterpart — User.alerts resolved through _entities — is a
    // federation-internal query the gateway does not expose to clients, so it
    // is reached only service-side; the service-level test covers it.
  });
});

describe('PROTO-003 — a path that reaches every object', () => {
  const path = '__proto__.webhook';

  test('PROTO-003: the counterparts refuse the climbing path, through the gateway', async () => {
    await reset();
    const byEnum = await query(
      'mutation($name: ChannelName!, $enabled: Boolean!) { setChannel(name: $name, enabled: $enabled) { webhook } }',
      { token: alice(), variables: { name: path, enabled: true } },
    );
    expect(errorCode(byEnum)).toBe('BAD_USER_INPUT');
    expect(byEnum.errors?.[0]?.message).toContain('ChannelName');

    const byInput = await query(
      'mutation($input: ChannelsInput!) { setChannels(input: $input) { webhook } }',
      { token: alice(), variables: { input: { path, enabled: true } } },
    );
    expect(errorCode(byInput)).toBe('BAD_USER_INPUT');
    expect(byInput.errors?.[0]?.message).toContain('path');
  });

  test('PROTO-003: setChannelByPath walks onto the prototype, through the gateway', async () => {
    await reset();
    const off = await query(
      'mutation { setChannel(name: WEBHOOK, enabled: false) { webhook } }',
      { token: alice() },
    );
    expect(off.data).toMatchObject({ setChannel: { webhook: false } });

    // The vulnerable operation accepts the __proto__ path the counterparts
    // refuse, and writes it: the mutation answers success. The process-wide
    // prototype mutation it leaves behind is asserted in process by the
    // service-level test (it does not cross the gateway as a readable value).
    const polluted = await query(
      'mutation($path: String!, $enabled: Boolean!) { setChannelByPath(path: $path, enabled: $enabled) { webhook } }',
      { token: alice(), variables: { path, enabled: true } },
    );
    expect(polluted.errors).toBeUndefined();
    expect(polluted.data?.setChannelByPath).toBeDefined();
  });
});
