import type { AuthenticatedRequest } from './request.js';
import type { TokenPayload } from './token.js';
import type { TokenVerifier } from './token-verifier.js';

export interface GraphContext {
  req: AuthenticatedRequest;
  user?: TokenPayload;
}

type RequestCarrier =
  Partial<AuthenticatedRequest> | { req: AuthenticatedRequest } | undefined;

export function graphContext(
  verifier: TokenVerifier,
): (carrier: RequestCarrier) => Promise<Partial<GraphContext>> {
  return async (carrier) => {
    const req = requestOf(carrier);
    const user = await verifier.callerOf(req);
    return user === undefined ? {} : { user };
  };
}

function requestOf(carrier: RequestCarrier): AuthenticatedRequest {
  const held = (carrier as { req?: AuthenticatedRequest } | undefined)?.req;
  return held ?? (carrier as AuthenticatedRequest);
}
