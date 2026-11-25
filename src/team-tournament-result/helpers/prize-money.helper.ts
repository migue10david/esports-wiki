export function toCents(value: string | number | null | undefined) {
  return value === null || value === undefined
    ? 0
    : Math.round(Number(value) * 100);
}

export function formatCents(value: number) {
  return (value / 100).toFixed(2);
}
