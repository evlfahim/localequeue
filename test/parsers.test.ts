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

import { parsePo, parseXliff } from '../src/core/parsers/index.js';

describe('parsePo', () => {
  it('parses simple msgid/msgstr pairs', () => {
    const src = `msgid ""\nmsgstr "Content-Type: text/plain; charset=UTF-8\\n"\n\nmsgid "hello"\nmsgstr "hallo"\n\nmsgid "world"\nmsgstr "welt"\n`;
    expect(parsePo(src)).toEqual({ hello: 'hallo', world: 'welt' });
  });
  it('joins multi-line strings', () => {
    const src = `msgid ""\nmsgstr ""\n\nmsgid "long"\nmsgstr "line1 "\n"line2"\n`;
    expect(parsePo(src)).toEqual({ long: 'line1 line2' });
  });
  it('unescapes sequences', () => {
    const src = `msgid "a\\nb"\nmsgstr "x\\ty"\n`;
    expect(parsePo(src)).toEqual({ 'a\nb': 'x\ty' });
  });
});

describe('parseXliff', () => {
  it('parses trans-units with target', () => {
    const src = `<?xml version="1.0"?><xliff version="1.2"><file><body><trans-unit id="hello"><source>Hello</source><target>Hallo</target></trans-unit><trans-unit id="world"><source>World</source><target>Welt</target></trans-unit></body></file></xliff>`;
    expect(parseXliff(src)).toEqual({ hello: 'Hallo', world: 'Welt' });
  });
  it('falls back to source when target missing', () => {
    const src = `<?xml version="1.0"?><xliff><file><body><trans-unit id="a"><source>A</source></trans-unit></body></file></xliff>`;
    expect(parseXliff(src)).toEqual({ a: 'A' });
  });
});
