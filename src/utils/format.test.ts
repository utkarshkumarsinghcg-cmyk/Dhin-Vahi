import { it, expect } from '@jest/globals';
import { formatRupees, toIndianE164 } from './format';

it('formats with lakh grouping', () => {
  expect(formatRupees(12345650)).toBe('₹1,23,456.50');
  expect(formatRupees(180000)).toBe('₹1,800');
  expect(formatRupees(-5000)).toBe('-₹50');
});

it('groups every magnitude correctly', () => {
  expect(formatRupees(0)).toBe('₹0');
  expect(formatRupees(5)).toBe('₹0.05');
  expect(formatRupees(99)).toBe('₹0.99');
  expect(formatRupees(100)).toBe('₹1');
  expect(formatRupees(99900)).toBe('₹999');
  expect(formatRupees(100000)).toBe('₹1,000');
  expect(formatRupees(10000000)).toBe('₹1,00,000');
  expect(formatRupees(1000000000)).toBe('₹1,00,00,000');
  expect(formatRupees(12345, false)).toBe('123.45');
});

it('normalises Indian phone numbers', () => {
  expect(toIndianE164('98765 43210')).toBe('+919876543210');
  expect(toIndianE164('+91 98765-43210')).toBe('+919876543210');
  expect(toIndianE164('09876543210')).toBe('+919876543210');
  expect(toIndianE164('6987654321')).toBe('+916987654321');
  expect(toIndianE164('12345')).toBeNull();
  expect(toIndianE164('5876543210')).toBeNull();
  expect(toIndianE164('0987654321')).toBeNull();
});
