import {
  Injectable,
  Logger,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import type { Observable } from 'rxjs';

export const LABEL_RECORD = 'alert-label';

export function labelOfCall(context: ExecutionContext): string | undefined {
  const holders = context.getArgs().flatMap((argument) => {
    if (typeof argument !== 'object' || argument === null) {
      return [];
    }
    const record = argument as { label?: unknown; input?: { label?: unknown } };
    return [record, record.input].filter(
      (candidate): candidate is { label: unknown } => candidate !== undefined,
    );
  });
  for (const holder of holders) {
    if (typeof holder.label === 'string') {
      return holder.label;
    }
  }
  return undefined;
}

@Injectable()
export class LabelRecordInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LABEL_RECORD);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const label = labelOfCall(context);
    if (label !== undefined) {
      this.logger.log(JSON.stringify({ record: LABEL_RECORD, label }));
    }
    return next.handle();
  }
}
