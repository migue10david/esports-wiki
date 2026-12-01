import type { TransformFnParams } from 'class-transformer';

/**
 * Converts the string values that arrive in query parameters into booleans.
 * Anything that is not "true" or "false" is passed through untouched so that
 * `@IsBoolean()` reports it.
 */
export function toBoolean({ value }: TransformFnParams): unknown {
  if (value === 'true') return true;
  if (value === 'false') return false;

  return value as unknown;
}
