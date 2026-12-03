import { describe, it, expect } from 'vitest';
import { parseJsonc, parseYaml, detectFormat, localeFromPath } from '../src/core/parsers/index.js';

describe('detectFormat', () => {
  it('detects extensions', () => {
    expect(detectFormat('a/b/en.json')).toBe('json');
    expect(detectFormat('a/b/en.jsonc')).toBe('jsonc');
    expect(detectFormat('a/b/en.yaml')).toBe('yaml');
    expect(detectFormat('a/b/en.yml')).toBe('yaml');
    expect(detectFormat('a/b/en.po')).toBe('po');
    expect(detectFormat('a/b/en.xliff')).toBe('xliff');
  });
  it('throws on unknown', () => {
    expect(() => detectFormat('a/b/en.txt')).toThrow();
  });
});

describe('localeFromPath', () => {
  it('strips extension and dirs', () => {
    expect(localeFromPath('/x/y/en-US.json')).toBe('en-US');
    expect(localeFromPath('fr.yaml')).toBe('fr');
  });
});

describe('parseJsonc', () => {
  it('parses plain JSON', () => {
    expect(parseJsonc('{"a":"b"}')).toEqual({ a: 'b' });
  });
  it('strips comments and trailing commas', () => {
    const src = `{
      // line comment
      "a": "b", /* block */
      "c": "d",
    }`;
    expect(parseJsonc(src)).toEqual({ a: 'b', c: 'd' });
  });
  it('keeps comment-like text inside strings', () => {
    expect(parseJsonc('{"a":"http://x/*y*/"}')).toEqual({ a: 'http://x/*y*/' });
  });
  it('flattens nested objects', () => {
    expect(parseJsonc('{"a":{"b":"c","d":{"e":"f"}}}')).toEqual({ 'a.b': 'c', 'a.d.e': 'f' });
  });
  it('stringifies numbers and booleans', () => {
    expect(parseJsonc('{"n":42,"b":true}')).toEqual({ n: '42', b: 'true' });
  });
});

describe('parseYaml', () => {
  it('parses flat yaml', () => {
    expect(parseYaml('a: b\nc: d\n')).toEqual({ a: 'b', c: 'd' });
  });
  it('flattens nested yaml', () => {
    expect(parseYaml('a:\n  b: c\n  d:\n    e: f\n')).toEqual({ 'a.b': 'c', 'a.d.e': 'f' });
  });
});
