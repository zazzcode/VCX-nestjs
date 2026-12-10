import { Injectable, Logger } from '@nestjs/common';
import type { ServiceName } from '@vcx/config';
import { BACKENDS } from '../config/ports.js';
import { InternalClientService } from '../internal/internal-client.service.js';

export interface ServiceHealth {
  status: string;
  service: string;
  store?: { engine: string; connected: boolean };
}

export interface LabHealth {
  status: 'ok' | 'unavailable';
  services: Record<
    ServiceName,
    ServiceHealth | { status: 'unavailable'; service: string }
  >;
}

export type ResetReport = Record<ServiceName, 'ok' | 'unavailable'>;

@Injectable()
export class LabService {
  private readonly logger = new Logger(LabService.name);

  constructor(private readonly internal: InternalClientService) {}

  async health(): Promise<LabHealth> {
    const services = Object.fromEntries(
      await Promise.all(
        BACKENDS.map(async (service) => [
          service,
          await this.report(service, () => this.internal.health(service)),
        ]),
      ),
    ) as LabHealth['services'];

    const unavailable = Object.values(services).some(
      (health) => health.status !== 'ok' || health.store?.connected === false,
    );
    return { status: unavailable ? 'unavailable' : 'ok', services };
  }

  async reset(): Promise<ResetReport> {
    const entries = await Promise.all(
      BACKENDS.map(
        async (service) =>
          [
            service,
            (await this.report(service, () => this.internal.reset(service)))
              .status === 'ok'
              ? 'ok'
              : 'unavailable',
          ] as const,
      ),
    );
    return Object.fromEntries(entries) as ResetReport;
  }

  private async report(
    service: ServiceName,
    ask: () => Promise<unknown>,
  ): Promise<ServiceHealth | { status: 'unavailable'; service: string }> {
    try {
      const answer = (await ask()) as ServiceHealth;
      return {
        status: answer.status,
        service: answer.service,
        store: answer.store,
      };
    } catch (error) {
      this.logger.warn(
        `${service} is unavailable: ${error instanceof Error ? error.message : String(error)}`,
      );
      return { status: 'unavailable', service };
    }
  }
}
