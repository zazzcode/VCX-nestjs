import { describe, expect, it, vi } from 'vitest';
import { graphql } from './graphql.js';
import { request } from './request.js';

vi.mock('./request.js');

const mockedRequest = vi.mocked(request);

describe('graphql', () => {
  it('carries the status of the response in its answer', async () => {
    mockedRequest.mockResolvedValue(
      new Response(JSON.stringify({ data: { ping: 'pong' } }), { status: 401 }),
    );

    const answer = await graphql('http://127.0.0.1:3999/graphql', '{ ping }');

    expect(answer.status).toBe(401);
    expect(answer.data).toEqual({ ping: 'pong' });
  });
});
