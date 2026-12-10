import { Injectable } from '@nestjs/common';
import { BACKENDS } from '../config/ports.js';

export interface StatusReport {
  status: 'ok';
  service: 'gateway';
  caller: string;
  backendServices: readonly string[];
}

@Injectable()
export class StatusService {
  report(name: string): StatusReport {
    return {
      status: 'ok',
      service: 'gateway',
      caller: name,
      backendServices: [...BACKENDS],
    };
  }

  page(name: string): string {
    return `<!DOCTYPE html>
<html lang="en">
  <head>
    <title>VCX status</title>
  </head>
  <body>
    <h1>VCX status</h1>
    <p>ok — the gateway is up.</p>
    <p>Hello, ${escapeHtml(name)}.</p>
    <ul>
${BACKENDS.map((service) => `      <li>${service}</li>`).join('\n')}
    </ul>
  </body>
</html>
`;
  }
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
