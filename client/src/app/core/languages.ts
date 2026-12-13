import { NoteColor } from './models';

/** What the ask panel helps with: terminal commands for the user's machine, or code in a language. */
export type HelpMode = 'terminal' | 'code';

export interface Language {
  name: string;
  /** Default sticky-note color for snippets in this language. Terminal notes stay yellow. */
  color: NoteColor;
  /** Line-comment markers, for highlighting. */
  comments: readonly string[];
}

const C_LIKE = ['//'];
const HASH = ['#'];

/** Popular languages, roughly by how often people look things up in them. */
export const LANGUAGES: readonly Language[] = [
  { name: 'Python', color: 'blue', comments: HASH },
  { name: 'JavaScript', color: 'orange', comments: C_LIKE },
  { name: 'TypeScript', color: 'purple', comments: C_LIKE },
  { name: 'Java', color: 'red', comments: C_LIKE },
  { name: 'C#', color: 'green', comments: C_LIKE },
  { name: 'C++', color: 'pink', comments: C_LIKE },
  { name: 'C', color: 'gray', comments: C_LIKE },
  { name: 'Go', color: 'blue', comments: C_LIKE },
  { name: 'Rust', color: 'brown', comments: C_LIKE },
  { name: 'PHP', color: 'purple', comments: ['//', '#'] },
  { name: 'Ruby', color: 'red', comments: HASH },
  { name: 'Kotlin', color: 'orange', comments: C_LIKE },
  { name: 'Swift', color: 'pink', comments: C_LIKE },
  { name: 'Dart', color: 'blue', comments: C_LIKE },
  { name: 'SQL', color: 'gray', comments: ['--'] },
  { name: 'Lua', color: 'purple', comments: ['--'] },
  { name: 'R', color: 'green', comments: HASH },
  { name: 'Haskell', color: 'brown', comments: ['--'] },
];

export const DEFAULT_LANGUAGE = 'Python';
export const LANGUAGE_MAX = 40;

const OTHER_COLORS: readonly NoteColor[] = ['blue', 'green', 'purple', 'pink', 'orange', 'brown', 'red', 'gray'];

export function findLanguage(name: string): Language | undefined {
  const key = name.trim().toLowerCase();
  return LANGUAGES.find((l) => l.name.toLowerCase() === key);
}

/** The default note color for a language: its own, or a stable pick for one typed in by hand. */
export function languageColor(name: string): NoteColor {
  const known = findLanguage(name);
  if (known) return known.color;
  let hash = 0;
  for (const ch of name.trim().toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return OTHER_COLORS[Math.abs(hash) % OTHER_COLORS.length];
}

/** Comment markers to highlight; unknown languages get the two most common. */
export function commentMarkers(name: string): readonly string[] {
  return findLanguage(name)?.comments ?? ['//', '#'];
}

export function sanitizeLanguage(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, LANGUAGE_MAX) : DEFAULT_LANGUAGE;
}
