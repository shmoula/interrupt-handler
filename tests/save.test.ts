import { describe, expect, it } from 'vitest';
import { freshSave, loadSave, SAVE_KEY, saveSave, type SaveStorage } from '../src/save';

function memory(initial?: string): SaveStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  if (initial !== undefined) data.set('interrupt-handler', initial);
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

describe('save', () => {
  it('uses the key from the spec', () => {
    expect(SAVE_KEY).toBe('interrupt-handler');
  });

  it('has sound on and modem never moved in a fresh state', () => {
    expect(freshSave()).toEqual({ best: {}, skipped: [], sound: true, modemMoved: false });
  });

  it('round-trips through storage in the spec shape', () => {
    const s = memory();
    const state = { best: { 1: 120, 3: 230 }, skipped: [2], sound: false, modemMoved: true };
    saveSave(s, state);
    expect(JSON.parse(s.data.get('interrupt-handler') ?? '')).toEqual({
      best: { '1': 120, '3': 230 },
      skipped: [2],
      sound: false,
      modemMoved: true,
    });
    expect(loadSave(s)).toEqual(state);
  });

  it('loads a best of 0 instead of dropping the whole save', () => {
    const s = memory();
    const state = { best: { 1: 0, 2: 150 }, skipped: [], sound: false, modemMoved: true };
    saveSave(s, state);
    expect(loadSave(s)).toEqual(state);
  });

  it('gives a fresh state for a negative or fractional best', () => {
    expect(loadSave(memory('{"best":{"1":-1},"skipped":[],"sound":true,"modemMoved":false}'))).toEqual(freshSave());
    expect(loadSave(memory('{"best":{"1":1.5},"skipped":[],"sound":true,"modemMoved":false}'))).toEqual(freshSave());
  });

  it('gives a fresh state for missing data', () => {
    expect(loadSave(memory())).toEqual(freshSave());
  });

  it('gives a fresh state for broken JSON', () => {
    expect(loadSave(memory('{oops'))).toEqual(freshSave());
  });

  it.each([
    ['null', 'null'],
    ['a number', '5'],
    ['an array', '[]'],
    ['missing sound', '{"best":{},"skipped":[],"modemMoved":false}'],
    ['sound not a boolean', '{"best":{},"skipped":[],"sound":1,"modemMoved":false}'],
    ['modemMoved not a boolean', '{"best":{},"skipped":[],"sound":true,"modemMoved":"no"}'],
    ['best as a list', '{"best":[1],"skipped":[],"sound":true,"modemMoved":false}'],
    ['best with a text value', '{"best":{"1":"x"},"skipped":[],"sound":true,"modemMoved":false}'],
    ['best with a bad room key', '{"best":{"a":5},"skipped":[],"sound":true,"modemMoved":false}'],
    ['skipped not a list', '{"best":{},"skipped":3,"sound":true,"modemMoved":false}'],
    ['skipped with text', '{"best":{},"skipped":["1"],"sound":true,"modemMoved":false}'],
  ])('gives a fresh state for wrongly shaped data: %s', (_name, json) => {
    expect(loadSave(memory(json))).toEqual(freshSave());
  });

  it('gives a fresh state when storage is blocked', () => {
    const blocked: SaveStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadSave(blocked)).toEqual(freshSave());
    expect(loadSave(null)).toEqual(freshSave());
  });

  it('never throws when saving fails', () => {
    const blocked: SaveStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(() => saveSave(blocked, freshSave())).not.toThrow();
    expect(() => saveSave(null, freshSave())).not.toThrow();
  });
});
