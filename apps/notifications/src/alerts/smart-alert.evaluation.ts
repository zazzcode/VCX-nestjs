import type { AlertEntity } from './alert.entity.js';

export function evaluateExpression(
  alert: AlertEntity,
  price: string,
  threshold: string | null,
): unknown {
  return eval(alert.expression ?? 'false');
}
