import type { GraphQLFormattedError } from 'graphql';

const CODE_BY_STATUS: Readonly<Record<number, string>> = {
  400: 'BAD_USER_INPUT',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'BAD_USER_INPUT',
  503: 'SERVICE_UNAVAILABLE',
};

export function errorCodeFor(status: number): string {
  return CODE_BY_STATUS[status] ?? 'INTERNAL_SERVER_ERROR';
}

export function formatGraphQLError(
  formattedError: GraphQLFormattedError,
): GraphQLFormattedError {
  const extensions = formattedError.extensions ?? {};
  const status = extensions.status;
  const code =
    typeof status === 'number'
      ? errorCodeFor(status)
      : extensions.code === 'BAD_REQUEST'
        ? 'BAD_USER_INPUT'
        : extensions.code;
  return { ...formattedError, extensions: { ...extensions, code } };
}
