import test from 'node:test';
import assert from 'node:assert/strict';
import { periodPasses, periodPassCampaign, isPeriodPassCampaignActive, kstDateKey, watchPeriodPassCampaign } from '../src/lib/period-pass.js';

test('shows the campaign only during Dec 18–31 in Korea', () => {
  assert.equal(isPeriodPassCampaignActive(Date.parse('2026-12-17T23:59:59+09:00')), false);
  assert.equal(isPeriodPassCampaignActive(Date.parse('2026-12-18T00:00:00+09:00')), true);
  assert.equal(isPeriodPassCampaignActive(Date.parse('2026-12-31T23:59:59+09:00')), true);
  assert.equal(isPeriodPassCampaignActive(Date.parse('2027-01-01T00:00:00+09:00')), false);
});

test('pricing persists independently from the campaign', () => {
  assert.deepEqual(periodPasses.map(({ weeks, weekly, price }) => [weeks, weekly, weeks * weekly, price]), [
    [4, 2, 8, 180000], [4, 3, 12, 240000], [12, 2, 24, 480000], [12, 3, 36, 660000],
  ]);
  assert.equal(periodPassCampaign.link, '/price/#period-pass');
});

test('today dismissal uses Korean midnight, not the visitor timezone', () => {
  assert.equal(kstDateKey(Date.parse('2026-12-20T14:59:59Z')), '2026-12-20');
  assert.equal(kstDateKey(Date.parse('2026-12-20T15:00:00Z')), '2026-12-21');
});

test('refresh automatically closes the campaign at the end boundary', () => {
  let now = periodPassCampaign.end - 1;
  let timer;
  const renders = [];
  const mockWindow = {
    clearTimeout() {},
    setTimeout(fn, delay) { timer = { fn, delay }; return 1; },
    addEventListener() {}, removeEventListener() {},
  };
  const mockDocument = { addEventListener() {}, removeEventListener() {} };
  const stop = watchPeriodPassCampaign(active => renders.push(active), mockWindow, mockDocument, () => now);
  assert.deepEqual(renders, [true]);
  assert.equal(timer.delay, 1);
  now = periodPassCampaign.end;
  timer.fn();
  assert.deepEqual(renders, [true, false]);
  stop();
});
