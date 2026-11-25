export function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  if ('code' in error && error.code === '23505') {
    return true;
  }

  if ('cause' in error) {
    return isUniqueViolation(error.cause);
  }

  return false;
}

export function getUniqueViolationConstraint(
  error: unknown,
): string | undefined {
  if (typeof error !== 'object' || error === null) {
    return undefined;
  }

  if ('constraint' in error && typeof error.constraint === 'string') {
    return error.constraint;
  }

  if ('constraint_name' in error && typeof error.constraint_name === 'string') {
    return error.constraint_name;
  }

  if ('cause' in error) {
    const nested = getUniqueViolationConstraint(error.cause);
    if (nested) return nested;
  }

  return undefined;
}
