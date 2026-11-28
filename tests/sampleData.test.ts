import assert from 'node:assert/strict';
import test from 'node:test';
import { SAMPLE_MARKETS, sampleDetailFor, sampleSeries } from '../src/utils/sampleData.ts';

test('sample series is deterministic, only the timestamps differ', () => {
  const first = sampleSeries('bitcoin', 7).map((point) => point[1]);
  const second = sampleSeries('bitcoin', 7).map((point) => point[1]);

  assert.deepEqual(first, second);
});

test('sample series stays inside its own source range', () => {
  const source = SAMPLE_MARKETS[0].sparkline_in_7d!.price;
  const low = Math.min(...source);
  const high = Math.max(...source);

  for (const [, price] of sampleSeries('bitcoin', 30)) {
    assert.ok(price >= low - 0.01 && price <= high + 0.01, `${price} outside ${low}–${high}`);
  }
});

test('sample series covers the requested window', () => {
  const series = sampleSeries('ethereum', 1);
  const span = series[series.length - 1][0] - series[0][0];

  assert.equal(series.length, 24);
  assert.ok(Math.abs(span - 24 * 60 * 60 * 1000) < 1000);
});

test('unknown coins still get a detail payload', () => {
  const detail = sampleDetailFor('a-coin-we-do-not-know');

  assert.equal(detail.id, SAMPLE_MARKETS[0].id);
  assert.ok(detail.market_data.current_price.usd > 0);
});
