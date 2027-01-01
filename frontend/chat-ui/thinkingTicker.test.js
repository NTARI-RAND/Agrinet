const { test } = require('node:test');
const assert = require('node:assert/strict');

// A fake animation clock: frames run only when the test advances time.
function frameClock() {
  let next = 1;
  const pending = new Map();
  return {
    requested: 0,
    requestFrame(callback) { this.requested += 1; pending.set(next, callback); return next++; },
    cancelFrame(id) { pending.delete(id); },
    get pending() { return pending.size; },
    advance(time) {
      const due = [...pending.values()];
      pending.clear();
      for (const callback of due) callback(time);
    },
  };
}

test('an idle ticker schedules no frames and shows no text', async () => {
  const { runTicker } = await import('./src/thinkingTicker.mjs');
  const clock = frameClock();
  const shown = [];
  const ticker = runTicker({ active: false, messages: ['Thinking'], onText: (text) => shown.push(text), ...clock });
  for (let t = 0; t < 5000; t += 16) clock.advance(t);
  ticker.stop();
  assert.equal(clock.requested, 0);
  assert.deepEqual(shown, ['']);
});

test('an active ticker types its phrase and stops scheduling when stopped', async () => {
  const { runTicker } = await import('./src/thinkingTicker.mjs');
  const clock = frameClock();
  const shown = [];
  const ticker = runTicker({ active: true, messages: ['Thinking'], rate: 100, onText: (text) => shown.push(text), ...clock });
  for (let t = 0; t <= 80; t += 10) clock.advance(t);
  assert.equal(shown.at(-1), 'Thinking');
  ticker.stop();
  assert.equal(clock.pending, 0);
  const requested = clock.requested;
  clock.advance(1000);
  assert.equal(clock.requested, requested);
});

test('each activation starts the next phrase', async () => {
  const { runTicker } = await import('./src/thinkingTicker.mjs');
  const messages = ['One', 'Two'];
  const first = frameClock();
  const shownFirst = [];
  const a = runTicker({ active: true, messages, rate: 100, onText: (t) => shownFirst.push(t), ...first });
  for (let t = 0; t <= 40; t += 10) first.advance(t);
  a.stop();
  const second = frameClock();
  const shownSecond = [];
  const b = runTicker({ active: true, messages, phraseIndex: a.phraseIndex(), rate: 100, onText: (t) => shownSecond.push(t), ...second });
  for (let t = 0; t <= 40; t += 10) second.advance(t);
  b.stop();
  assert.ok(shownFirst.includes('One'));
  assert.ok(!shownFirst.includes('Two'));
  assert.ok(shownSecond.includes('Two'));
});
