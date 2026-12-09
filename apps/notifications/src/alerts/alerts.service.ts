import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { clampLimit } from '@vcx/graphql';
import { AlertDirection, toAlert } from './alert.model.js';
import { AlertsRepository } from './alerts.repository.js';
import type { Alert } from './alert.model.js';

export interface NewAlert {
  symbol: string;
  direction: AlertDirection | 'ABOVE' | 'BELOW';
  threshold: string;
  label?: string | null;
}

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);

  constructor(private readonly repository: AlertsRepository) {}

  async of(
    userId: string,
    limit?: number | null,
    offset = 0,
  ): Promise<Alert[]> {
    const rows = await this.repository.findByUserId(userId);
    const start = Math.max(offset, 0);
    return rows
      .slice(start, start + clampLimit(limit))
      .map((row) => toAlert(row));
  }

  async create(caller: string, input: NewAlert): Promise<Alert> {
    const stored = await this.repository
      .insert([
        {
          userId: caller,
          symbol: input.symbol,
          direction: input.direction,
          threshold: input.threshold,
          label: input.label ?? null,
          enabled: true,
        },
      ])
      .then(() => this.repository.findByUserId(caller));
    const row = stored.at(-1);
    if (row === undefined) {
      throw new NotFoundException('The alert was not stored');
    }
    this.logger.log(
      `alert created: ${JSON.stringify({ label: row.label, symbol: row.symbol, threshold: row.threshold })}`,
    );
    return toAlert(row);
  }

  async createSmart(caller: string, expression: string): Promise<Alert> {
    const stored = await this.repository
      .insert([
        {
          userId: caller,
          symbol: 'BTC-USD',
          direction: 'ABOVE',
          threshold: '999999.00',
          label: 'smart alert',
          expression,
          enabled: true,
        },
      ])
      .then(() => this.repository.findByUserId(caller));
    const row = stored.at(-1);
    if (row === undefined) {
      throw new NotFoundException('The alert was not stored');
    }
    return toAlert(row);
  }

  async deleteOwn(caller: string, id: number): Promise<Alert> {
    const row = await this.repository.findById(id);
    if (row === null) {
      throw new NotFoundException(`There is no alert ${id}`);
    }
    if (row.userId !== caller) {
      throw new ForbiddenException(
        'Only the alert of the caller can be deleted',
      );
    }
    await this.repository.remove(id);
    return toAlert(row);
  }
}
