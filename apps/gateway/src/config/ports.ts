import { services, type ServiceName } from '@vcx/config';

export const BACKENDS: readonly ServiceName[] = [
  'accounts',
  'trading',
  'notifications',
];

export function portOf(environment: object, service: ServiceName): number {
  return (environment as Record<string, unknown>)[
    services[service].portVariable
  ] as number;
}
