function countLineBreaks(value: string, start: number, end: number): number {
  let count = 0;
  for (let index = value.indexOf('\n', start); index !== -1 && index < end;
    index = value.indexOf('\n', index + 1)) {
    count++;
  }
  return count;
}

export function createPlainTextState(source: string) {
  const bom = source.startsWith('\uFEFF') ? '\uFEFF' : '';
  const original = source.slice(bom.length).replace(/\r\n?/g, '\n');
  const originalEndings: string[] = source.match(/\r\n|\r|\n/g) ?? [];
  const defaultEnding = originalEndings[0] ?? '\n';
  let value = original;
  let endings = originalEndings;

  return {
    value: original,
    update(next: string): string {
      if (next === original) {
        value = original;
        endings = originalEndings;
        return source;
      }

      let start = 0;
      while (start < value.length && start < next.length && value[start] === next[start]) start++;

      let oldEnd = value.length;
      let newEnd = next.length;
      while (oldEnd > start && newEnd > start && value[oldEnd - 1] === next[newEnd - 1]) {
        oldEnd--;
        newEnd--;
      }

      const firstBreak = countLineBreaks(value, 0, start);
      const removedCount = countLineBreaks(value, start, oldEnd);
      const insertedCount = countLineBreaks(next, start, newEnd);
      const removed = endings.slice(firstBreak, firstBreak + removedCount);
      const inserted = Array.from({ length: insertedCount }, (_, index) => removed[index] ?? defaultEnding);
      endings = endings.slice(0, firstBreak).concat(inserted, endings.slice(firstBreak + removedCount));
      value = next;

      let index = 0;
      return bom + next.replace(/\n/g, () => endings[index++]);
    }
  };
}
