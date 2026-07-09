export type ClassValue = string | false | null | undefined;

/** Minimal className joiner (no dependency). Falsy values are dropped. */
export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ');
}
