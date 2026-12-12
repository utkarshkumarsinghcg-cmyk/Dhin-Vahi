import { describe, it, expect } from '@jest/globals';
import { validateName, validatePhone, parseQuantityMl, parseRatePaise } from './validation';

describe('validation', () => {
  it('requires a name', () => {
    expect(validateName('   ')).toBe('errors.nameRequired');
    expect(validateName('Ramesh')).toBeNull();
  });

  it('accepts empty or valid Indian mobile numbers only', () => {
    expect(validatePhone('')).toBeNull();
    expect(validatePhone('98765 43210')).toBeNull();
    expect(validatePhone('+91 98765 43210')).toBeNull();
    expect(validatePhone('12345')).toBe('errors.phoneInvalid');
  });

  it('parses litres to ml in 50ml steps', () => {
    expect(parseQuantityMl('1.5')).toBe(1500);
    expect(parseQuantityMl('1,25')).toBe(1250);
    expect(parseQuantityMl('0')).toBeNull();
    expect(parseQuantityMl('abc')).toBeNull();
    expect(parseQuantityMl('1.01')).toBeNull();
  });

  it('parses rupees to paise without float drift', () => {
    expect(parseRatePaise('62.50')).toBe(6250);
    expect(parseRatePaise('0')).toBeNull();
  });
});
