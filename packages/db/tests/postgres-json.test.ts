import { describe, expect, it } from 'vitest';
import { jsonParameterType } from '../src/postgres.ts';

describe('postgres adapter JSON parameters', () => {
  it('passes pre-serialised JSON through instead of encoding it twice', () => {
    const text = JSON.stringify({ key: 'a', nested: [1, 2] });
    expect(jsonParameterType.serialize(text)).toBe(text);
    expect(JSON.parse(jsonParameterType.serialize(text) as string)).toEqual({ key: 'a', nested: [1, 2] });
  });

  it('serialises objects and arrays that are passed directly', () => {
    expect(jsonParameterType.serialize({ a: 1 })).toBe('{"a":1}');
    expect(jsonParameterType.serialize([1, 2])).toBe('[1,2]');
  });

  it('applies to both json and jsonb', () => {
    expect(jsonParameterType.to).toBe(114);
    expect(jsonParameterType.from).toEqual([114, 3802]);
  });
});
