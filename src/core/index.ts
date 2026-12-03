export * from './parsers/index.js';
export * from './scanner/index.js';

export const CORE_VERSION = '0.1.0';

export interface LocaleFile {
  path: string;
  locale: string;
  format: 'json' | 'jsonc' | 'yaml' | 'po' | 'xliff';
  entries: Record<string, string>;
}

export interface KeyReference {
  key: string;
  file: string;
  line: number;
  column: number;
  snippet: string;
}

export interface ScanResult {
  locales: LocaleFile[];
  references: KeyReference[];
}

export function scan(_root: string): ScanResult {
  return { locales: [], references: [] };
}
