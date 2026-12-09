import { Transform } from 'class-transformer';
import { plainToInstance, type ClassConstructor } from 'class-transformer';
import { validateSync, type ValidationError } from 'class-validator';

export const Integer = (): PropertyDecorator =>
  Transform(({ value }) => (typeof value === 'string' ? Number(value) : value));

export function validateEnvironment<T extends object>(
  Environment: ClassConstructor<T>,
  environment: Record<string, string | undefined> = process.env,
): T {
  const validated = plainToInstance(Environment, environment, {
    exposeUnsetFields: false,
  });
  const errors: ValidationError[] = validateSync(validated as object, {
    whitelist: true,
  });
  if (errors.length > 0) {
    const problems = errors.map(
      (error) =>
        `${error.property}: ${Object.values(error.constraints ?? {}).join(', ')}`,
    );
    throw new Error(`Invalid environment:\n  ${problems.join('\n  ')}`);
  }
  return validated;
}
