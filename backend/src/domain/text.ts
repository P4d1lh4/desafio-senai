const CONTROL_CHARACTER = /\p{Cc}/u;
const EDGE_SPACES = /^ +| +$/g;
const REPEATED_SPACES = / {2,}/g;
const LETTER = /\p{L}/u;
const ACCENT_MARKS = /\p{Mn}/gu;

export function hasControlCharacters(text: string): boolean {
  return CONTROL_CHARACTER.test(text);
}

export function normalizeSpaces(text: string): string {
  return text.replace(EDGE_SPACES, '').replace(REPEATED_SPACES, ' ');
}

export function characterCount(text: string): number {
  return [...text].length;
}

export function isLetter(character: string): boolean {
  return LETTER.test(character);
}

export function countWords(text: string): number {
  return text.split(' ').filter((token) => LETTER.test(token)).length;
}

export function accentInsensitiveKey(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(ACCENT_MARKS, '');
}

export function containsIgnoringAccents(text: string, search: string): boolean {
  return accentInsensitiveKey(text).includes(accentInsensitiveKey(search));
}

function codePoints(text: string): number[] {
  return Array.from(text, (character) => character.codePointAt(0) ?? 0);
}

export function compareAlphabetically(left: string, right: string): number {
  const leftPoints = codePoints(accentInsensitiveKey(left));
  const rightPoints = codePoints(accentInsensitiveKey(right));
  const sharedLength = Math.min(leftPoints.length, rightPoints.length);
  for (let index = 0; index < sharedLength; index += 1) {
    if (leftPoints[index] !== rightPoints[index]) {
      return leftPoints[index] - rightPoints[index];
    }
  }
  return leftPoints.length - rightPoints.length;
}

export interface Named {
  readonly id: number;
  readonly name: string;
}

export function compareByNameThenId(left: Named, right: Named): number {
  return compareAlphabetically(left.name, right.name) || left.id - right.id;
}
