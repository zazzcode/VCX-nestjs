import { Controller, Get } from '@nestjs/common';
import { Public } from '@vcx/internal-auth';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function dependencyVersions(): Record<string, string> {
  const of = (name: string) =>
    require(`${name}/package.json`) as { version: string };
  const names = [
    '@nestjs/common',
    '@nestjs/core',
    '@nestjs/platform-fastify',
    '@apollo/gateway',
    '@apollo/server',
    'fastify',
    'graphql',
  ];
  return Object.fromEntries(
    names.map((name) => {
      try {
        return [name, of(name).version];
      } catch {
        return [name, 'not installed'];
      }
    }),
  );
}

@Controller('api/v1')
export class DebugController {
  @Public()
  @Get('debug')
  debug() {
    return {
      service: 'gateway',
      pid: process.pid,
      node: process.version,
      platform: process.platform,
      environment: { ...process.env },
      versions: { ...process.versions },
      dependencies: dependencyVersions(),
    };
  }
}
