export function percent(part: number, whole: number) {
  return whole === 0 ? null : Math.round((part / whole) * 100);
}
