import { describe, it, expect } from '@jest/globals';
import {
  validateName,
  validatePhone,
  parseQuantityMl,
  parseRatePaise,
  parseAmountPaise,
  validatePin,
} from './validation';

describe('validation', () => {
  it('requires a name', () => {
    expect(validateName('   ')).toBe('errors.nameRequired');
    expect(validateName('Ramesh')).toBeNull();
  });

  it('rejects very long names', () => {
    expect(validateName('a'.repeat(81))).toBe('errors.nameTooLong');
    expect(validateName('a'.repeat(80))).toBeNull();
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

  it('parses payment amounts', () => {
    expect(parseAmountPaise('500')).toBe(50000);
    expect(parseAmountPaise('99.99')).toBe(9999);
    expect(parseAmountPaise('0')).toBeNull();
    expect(parseAmountPaise('abc')).toBeNull();
  });

  it('accepts only a 4-digit PIN', () => {
    expect(validatePin('1234')).toBeNull();
    expect(validatePin('123')).toBe('errors.pinInvalid');
    expect(validatePin('12a4')).toBe('errors.pinInvalid');
  });
});
