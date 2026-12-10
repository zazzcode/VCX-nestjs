import { describe, expect, it, vi } from 'vitest';
import { graphql } from './graphql.js';
import { request } from './request.js';

vi.mock('./request.js');

const mockedRequest = vi.mocked(request);

describe('graphql', () => {
  it('answers with the parsed body and no status key of its own', async () => {
    const body = { data: { ping: 'pong' } };
    mockedRequest.mockResolvedValue(
      new Response(JSON.stringify(body), { status: 401 }),
    );

    const answer = await graphql('http://127.0.0.1:3999/graphql', '{ ping }');

    expect(answer).toEqual(body);
    expect('status' in answer).toBe(false);
  });
});
