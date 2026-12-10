import { Injectable, type OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { Express } from 'express';
import path from 'node:path';

export const VIEWS_DIRECTORY = path.resolve(import.meta.dirname, '../../views');

@Injectable()
export class ViewsService implements OnModuleInit {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  onModuleInit(): void {
    const instance = this.adapterHost.httpAdapter?.getInstance<Express>();
    instance.set('view engine', 'ejs');
    instance.set('views', VIEWS_DIRECTORY);
  }
}
