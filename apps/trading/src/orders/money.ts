import { Decimal } from 'decimal.js';

export const DOLLAR_SCALE = 2;

export const COIN_SCALE = 8;

export function toDecimal(minorUnits: string, scale: number): string {
  return new Decimal(minorUnits).div(new Decimal(10).pow(scale)).toFixed(scale);
}
