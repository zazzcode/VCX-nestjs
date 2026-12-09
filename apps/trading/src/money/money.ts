import { BadRequestException } from '@nestjs/common';
import { Decimal } from 'decimal.js';

Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP });

export const DOLLAR_SCALE = 2;

export const COIN_SCALE = 8;

export enum Asset {
  USD = 'USD',
  BTC = 'BTC',
  ETH = 'ETH',
  SOL = 'SOL',
  XRP = 'XRP',
  DOGE = 'DOGE',
}

export const everyAsset: readonly Asset[] = Object.values(Asset);

export function scaleOf(asset: string): number {
  return asset === Asset.USD ? DOLLAR_SCALE : COIN_SCALE;
}

export function toDecimal(minorUnits: string | number, scale: number): string {
  return new Decimal(minorUnits).div(new Decimal(10).pow(scale)).toFixed(scale);
}

export function toMinorUnits(amount: string, scale: number): string | null {
  const minor = new Decimal(amount).times(new Decimal(10).pow(scale));
  return minor.isInteger() ? minor.toFixed(0) : null;
}

export function isMinorUnits(value: unknown): value is string {
  return typeof value === 'string' && /^-?\d{1,38}$/.test(value);
}

export function costOf(
  quantity: string,
  price: string,
  quantityScale: number,
  rounding: Decimal.Rounding,
): string {
  return new Decimal(quantity)
    .times(price)
    .div(new Decimal(10).pow(quantityScale))
    .toFixed(0, rounding);
}

export function requireAboveZero(
  amount: string,
  scale: number,
  name = 'amount',
): string {
  const minor = toMinorUnits(amount, scale);
  if (minor === null || minor.startsWith('-') || /^0+$/.test(minor)) {
    throw new BadRequestException(`${name} must be above zero`);
  }
  return minor;
}
