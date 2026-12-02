import type { Finding } from '@/types';

export type Piece = { text: string; findings: number[] };

export function flagged(text: string, findings: Finding[]): Piece[] {
  const phrases = new Map<string, number[]>();
  for (const finding of findings) {
    if (finding.resolved || !finding.phrase) continue;
    const key = finding.phrase.toLowerCase();
    phrases.set(key, [...(phrases.get(key) ?? []), finding.n]);
  }

  const spans = [...phrases]
    .map(([phrase, numbers]) => ({
      start: text.toLowerCase().indexOf(phrase),
      end: text.toLowerCase().indexOf(phrase) + phrase.length,
      numbers,
    }))
    .filter((span) => span.start >= 0)
    .sort((a, b) => a.start - b.start);

  const pieces: Piece[] = [];
  let at = 0;
  for (const span of spans) {
    if (span.start < at) continue;
    if (span.start > at) pieces.push({ text: text.slice(at, span.start), findings: [] });
    pieces.push({ text: text.slice(span.start, span.end), findings: span.numbers });
    at = span.end;
  }
  if (at < text.length) pieces.push({ text: text.slice(at), findings: [] });
  return pieces;
}

export type Change = { text: string; change: 'same' | 'removed' | 'added' };

export function diff(before: string, after: string): Change[] {
  const a = before.match(/\S+\s*/g) ?? [];
  const b = after.match(/\S+\s*/g) ?? [];
  const same = (i: number, j: number) => a[i]?.trim() === b[j]?.trim();
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i]![j] = same(i, j)
        ? table[i + 1]![j + 1]! + 1
        : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
    }
  }

  const changes: Change[] = [];
  const push = (text: string, change: Change['change']) => {
    const last = changes.at(-1);
    if (last?.change === change) last.text += text;
    else changes.push({ text, change });
  };
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (same(i, j)) {
      push(b[j++]!, 'same');
      i++;
    } else if (table[i + 1]![j]! >= table[i]![j + 1]!) push(a[i++]!, 'removed');
    else push(b[j++]!, 'added');
  }
  while (i < a.length) push(a[i++]!, 'removed');
  while (j < b.length) push(b[j++]!, 'added');
  return tidy(changes);
}

// A lone space between two changes belongs to the change, and spaces at a change's edges stay
// outside it, so the marks hug whole phrases.
function tidy(changes: Change[]) {
  const out: Change[] = [];
  const push = (text: string, change: Change['change']) => {
    if (!text) return;
    const last = out.at(-1);
    if (last?.change === change) last.text += text;
    else out.push({ text, change });
  };
  changes.forEach((piece, index) => {
    const next = changes[index + 1];
    const gap = piece.change === 'same' && !piece.text.trim() && index > 0 && next;
    if (gap) return push(piece.text, next.change);
    if (piece.change === 'same') return push(piece.text, 'same');
    const [, lead = '', body = '', tail = ''] = /^(\s*)(.*?)(\s*)$/s.exec(piece.text) ?? [];
    if (out.at(-1)?.change === 'removed' && piece.change === 'added' && !lead) push(' ', 'same');
    push(lead, 'same');
    push(body, piece.change);
    push(tail, 'same');
  });
  return out;
}
