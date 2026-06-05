const RE_SPECIAL = /[.*+?^${}()|[\]\\]/g;

export function escapeRegex(str: string): string {
  return str.replace(RE_SPECIAL, '\\$&');
}
