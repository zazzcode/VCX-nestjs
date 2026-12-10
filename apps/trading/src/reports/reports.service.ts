import {
  BeforeApplicationShutdown,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Repository } from 'typeorm';
import { ReportEntity } from './report.entity.js';

export const REPORTS_DIRECTORY = fileURLToPath(
  new URL('../../reports/files/', import.meta.url),
);

export function resolveWithinReports(name: string): string {
  const directory = resolve(REPORTS_DIRECTORY);
  const resolved = resolve(directory, name);
  if (resolved !== directory && !resolved.startsWith(`${directory}/`)) {
    throw new ForbiddenException('A report is read under its own directory');
  }
  return resolved;
}

@Injectable()
export class ReportsService implements BeforeApplicationShutdown {
  constructor(
    @InjectRepository(ReportEntity)
    private readonly rows: Repository<ReportEntity>,
  ) {}

  async byId(id: number): Promise<ReportEntity | null> {
    return this.rows.findOneBy({ id });
  }

  async fileOf(callerId: string, storedName: string): Promise<Buffer> {
    const row = await this.rows.findOneBy({ storedName });
    if (row === null || row.userId !== callerId) {
      throw new NotFoundException(`There is no report ${storedName}`);
    }
    return this.readStored(storedName);
  }

  async readStored(storedName: string): Promise<Buffer> {
    return readFile(resolveWithinReports(storedName));
  }

  async write(storedName: string, contents: string): Promise<void> {
    await mkdir(REPORTS_DIRECTORY, { recursive: true });
    await writeFile(join(REPORTS_DIRECTORY, storedName), contents, 'utf8');
  }

  async clearFiles(): Promise<void> {
    await rm(REPORTS_DIRECTORY, { recursive: true, force: true });
  }

  async beforeApplicationShutdown(): Promise<void> {
    await this.clearFiles();
  }
}
