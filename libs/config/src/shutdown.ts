import type { INestApplication } from '@nestjs/common';

export function stopOnSignal(
  app: Pick<INestApplication, 'close'>,
  signals: readonly NodeJS.Signals[] = ['SIGINT', 'SIGTERM'],
): () => void {
  let closing: Promise<void> | undefined;
  const stop = (): Promise<void> =>
    (closing ??= app.close().then(
      () => process.exit(0),
      () => process.exit(1),
    ));
  for (const signal of signals) {
    process.on(signal, stop);
  }
  return () => {
    for (const signal of signals) {
      process.off(signal, stop);
    }
  };
}
