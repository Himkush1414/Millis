/** "1 run", "2 runs", "1,204 reactions". Pass `many` for irregular plurals. */
export function plural(count: number, one: string, many: string = `${one}s`): string {
  return `${count.toLocaleString()} ${count === 1 ? one : many}`;
}
