import { describe, it, expect } from 'vitest';
import { CORE_VERSION, scan } from '../src/core/index.js';

describe('core', () => {
  it('exposes a version', () => {
    expect(CORE_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
  it('scan returns empty result shape', () => {
    const r = scan('.');
    expect(r).toHaveProperty('locales');
    expect(r).toHaveProperty('references');
    expect(Array.isArray(r.locales)).toBe(true);
  });
});
