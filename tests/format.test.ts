import assert from 'node:assert/strict';
import test from 'node:test';
import {
  directionOf,
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
  formatQuantity,
} from '../src/utils/format.ts';

test('formatCurrency keeps the minus sign in front of the symbol', () => {
  assert.equal(formatCurrency(-1234.5), '-$1,234.50');
  assert.equal(formatCurrency(1234.5), '$1,234.50');
  assert.equal(formatCurrency(0), '$0.00');
});

test('formatCurrency rejects non-finite input instead of printing NaN', () => {
  assert.equal(formatCurrency(Number.NaN), '—');
  assert.equal(formatCurrency(Number.POSITIVE_INFINITY), '—');
});

test('formatPercent always carries the direction', () => {
  assert.equal(formatPercent(1.24), '+1.24%');
  assert.equal(formatPercent(-0.8), '-0.80%');
  assert.equal(formatPercent(0), '0.00%');
});

test('formatCompactCurrency abbreviates large caps', () => {
  assert.equal(formatCompactCurrency(1_260_000_000_000), '$1.26T');
  assert.equal(formatCompactCurrency(418_000_000_000), '$418B');
  assert.equal(formatCompactCurrency(0), '$0');
});

test('formatQuantity trims trailing zeros but keeps fractions', () => {
  assert.equal(formatQuantity(0.45), '0.45');
  assert.equal(formatQuantity(3), '3');
  assert.equal(formatQuantity(0.000001), '0.000001');
});

test('directionOf classifies sign without rounding', () => {
  assert.equal(directionOf(0.00001), 'up');
  assert.equal(directionOf(-0.00001), 'down');
  assert.equal(directionOf(0), 'flat');
});
