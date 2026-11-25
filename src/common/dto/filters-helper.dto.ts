import { and, type SQL } from 'drizzle-orm';

export type FilterBuilder = (value: unknown) => SQL | undefined;

export type FilterMap = Record<string, FilterBuilder>;

export function buildWhere<K extends string>(
  filterMap: Record<K, FilterBuilder>,
  filters: Partial<Record<K, unknown>>,
): SQL | undefined {
  const conditions: SQL[] = [];

  for (const key of Object.keys(filterMap) as K[]) {
    const value = filters[key];

    if (value === undefined || value === null || value === '') continue;

    const condition = filterMap[key](value);
    if (condition) conditions.push(condition);
  }

  return conditions.length ? and(...conditions) : undefined;
}
