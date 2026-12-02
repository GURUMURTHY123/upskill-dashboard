import { parse } from 'dotenv';
import { mergeLayers, parseSecretJson, toDotenv, validateProfile } from './merge-secrets';

describe('mergeLayers: runtime > secrets > profile > common', () => {
  const layers = {
    common: { A: 'common', B: 'common', C: 'common', D: 'common' },
    profile: { B: 'profile', C: 'profile', D: 'profile' },
    secrets: { C: 'secrets', D: 'secrets' },
    runtime: { D: 'runtime' },
  };

  it('applies the documented precedence per key', () => {
    expect(mergeLayers(layers)).toEqual({ A: 'common', B: 'profile', C: 'secrets', D: 'runtime' });
  });

  it('never copies unrelated process variables into the file', () => {
    const merged = mergeLayers({
      ...layers,
      runtime: { ...layers.runtime, PATH: '/usr/bin', HOME: '/root' },
    });
    expect(merged).not.toHaveProperty('PATH');
    expect(merged).not.toHaveProperty('HOME');
  });

  it('ignores an empty runtime override instead of blanking a real value', () => {
    expect(mergeLayers({ ...layers, runtime: { C: '' } }).C).toBe('secrets');
  });

  it('works with missing layers', () => {
    expect(mergeLayers({ runtime: {}, secrets: { X: '1' }, profile: {}, common: {} })).toEqual({
      X: '1',
    });
  });
});

describe('toDotenv', () => {
  it('round-trips awkward values through a real dotenv parser', () => {
    const original = {
      PLAIN: 'value',
      WITH_QUOTE: 'say "hi"',
      WITH_BACKSLASH: 'C:\\path\\to',
      WITH_SINGLE_QUOTE: "it's fine",
      WITH_BOTH_QUOTES: `it's "fine"`,
      WITH_LITERAL_BACKSLASH_N: 'C:\\new\\table',
      WITH_HASH: 'abc#def',
      WITH_EQUALS: 'a=b=c',
      MULTILINE: 'line1\nline2',
      EMPTY: '',
    };
    expect(parse(toDotenv(original))).toEqual(original);
  });

  it('writes keys in a stable order', () => {
    expect(toDotenv({ B: '2', A: '1' })).toBe("A='1'\nB='2'\n");
  });

  it('refuses a value it cannot represent rather than corrupting it', () => {
    expect(() => toDotenv({ X: 'a\nb"c' })).toThrow(/cannot be written/);
    expect(() => toDotenv({ X: `'"\`` })).toThrow(/every quote style/);
  });

  it('refuses a name that could break out of the file', () => {
    expect(() => toDotenv({ 'BAD\nINJECT': 'x' })).toThrow(/unsafe variable name/);
    expect(() => toDotenv({ lower: 'x' })).toThrow(/unsafe variable name/);
  });
});

describe('validateProfile', () => {
  it('defaults to development', () => {
    expect(validateProfile(undefined)).toBe('development');
    expect(validateProfile('')).toBe('development');
  });
  it('accepts the known profiles', () =>
    ['development', 'staging', 'production'].forEach((p) => expect(validateProfile(p)).toBe(p)));
  it('rejects a typo rather than guessing', () =>
    expect(() => validateProfile('prod')).toThrow(/Invalid profile "prod"/));
});

describe('parseSecretJson', () => {
  it('reads a JSON object and stringifies non-strings', () => {
    expect(parseSecretJson('{"A":"x","B":5,"C":true}')).toEqual({ A: 'x', B: '5', C: 'true' });
  });
  it('rejects non-JSON', () => expect(() => parseSecretJson('not json')).toThrow(/not valid JSON/));
  it('rejects an array or scalar', () => {
    expect(() => parseSecretJson('[1,2]')).toThrow(/JSON object/);
    expect(() => parseSecretJson('"str"')).toThrow(/JSON object/);
  });
});
