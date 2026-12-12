import { it, expect } from '@jest/globals';
import { formatRupees, toIndianE164 } from './format';

it('formats with lakh grouping', () => {
  expect(formatRupees(12345650)).toBe('₹1,23,456.50');
  expect(formatRupees(180000)).toBe('₹1,800');
  expect(formatRupees(-5000)).toBe('-₹50');
});

it('normalises Indian phone numbers', () => {
  expect(toIndianE164('98765 43210')).toBe('+919876543210');
  expect(toIndianE164('+91 98765-43210')).toBe('+919876543210');
  expect(toIndianE164('09876543210')).toBe('+919876543210');
  expect(toIndianE164('12345')).toBeNull();
});
