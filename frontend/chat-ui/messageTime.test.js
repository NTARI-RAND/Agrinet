const { test } = require('node:test');
const assert = require('node:assert/strict');

// A fixed clock and zone keep the expected strings independent of the machine running the tests.
const now = new Date('2026-12-21T15:00:00Z');
const options = { now, locale: 'en-US', timeZone: 'America/Chicago' };
// Some ICU releases put a narrow no-break space before AM/PM.
const plain = (text) => text.replace(/\s/g, ' ');

test('a message sent today shows only its local time', async () => {
  const { formatMessageTime } = await import('./src/messageTime.mjs');
  const time = formatMessageTime('2026-12-21T14:05:00.000Z', options);
  assert.equal(time.dateTime, '2026-12-21T14:05:00.000Z');
  assert.equal(plain(time.text), '8:05 AM');
  assert.equal(plain(time.label), 'Monday, December 21, 2026 at 8:05 AM');
});

test('a message from yesterday adds the day to the visible time', async () => {
  const { formatMessageTime } = await import('./src/messageTime.mjs');
  const time = formatMessageTime(Date.parse('2026-12-20T23:30:00Z'), options);
  assert.equal(time.dateTime, '2026-12-20T23:30:00.000Z');
  assert.equal(plain(time.text), 'Dec 20, 5:30 PM');
  assert.equal(plain(time.label), 'Sunday, December 20, 2026 at 5:30 PM');
});

test('a message from last year adds the year to the visible time', async () => {
  const { formatMessageTime } = await import('./src/messageTime.mjs');
  const time = formatMessageTime(Date.parse('2025-12-21T14:05:00Z'), options);
  assert.equal(plain(time.text), 'Dec 21, 2025, 8:05 AM');
  assert.equal(plain(time.label), 'Sunday, December 21, 2025 at 8:05 AM');
});

test('the calendar day is judged in the reader’s time zone, not UTC', async () => {
  const { formatMessageTime } = await import('./src/messageTime.mjs');
  // 02:00 UTC on the 21st is still the evening of the 20th in Chicago.
  const sent = '2026-12-21T02:00:00Z';
  assert.equal(plain(formatMessageTime(sent, options).text), 'Dec 20, 8:00 PM');
  assert.equal(plain(formatMessageTime(sent, { ...options, timeZone: 'UTC' }).text), '2:00 AM');
});

test('the visible and accessible text follow the reader’s locale', async () => {
  const { formatMessageTime } = await import('./src/messageTime.mjs');
  const time = formatMessageTime('2025-12-21T14:05:00Z', { ...options, locale: 'en-GB' });
  // Day before month and a 24-hour clock; exact punctuation varies by ICU release.
  assert.match(plain(time.text), /^21 Dec 2025,? 0?8:05$/);
  assert.match(plain(time.label), /^Sunday,? 21 December 2025(,| at) 08:05$/);
});

test('messages without a usable timestamp have no time', async () => {
  const { formatMessageTime } = await import('./src/messageTime.mjs');
  for (const timestamp of [undefined, null, '', 'not a date', Number.NaN, true, {}]) {
    assert.equal(formatMessageTime(timestamp, options), null, String(timestamp));
  }
});
