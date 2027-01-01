const { test } = require('node:test');
const assert = require('node:assert/strict');

const enter = (overrides = {}) => ({ key: 'Enter', shiftKey: false, nativeEvent: {}, ...overrides });

test('plain Enter sends the message', async () => {
  const { shouldSendOnKeyDown } = await import('./src/composerKeys.mjs');
  assert.equal(shouldSendOnKeyDown(enter()), true);
});

test('Enter that confirms an IME composition does not send', async () => {
  const { shouldSendOnKeyDown } = await import('./src/composerKeys.mjs');
  assert.equal(shouldSendOnKeyDown(enter({ nativeEvent: { isComposing: true } })), false);
  // Safari reports the composition-confirming Enter as keyCode 229 after compositionend.
  assert.equal(shouldSendOnKeyDown(enter({ keyCode: 229 })), false);
  assert.equal(shouldSendOnKeyDown(enter({ nativeEvent: { keyCode: 229 } })), false);
});

test('Shift+Enter and other keys never send', async () => {
  const { shouldSendOnKeyDown } = await import('./src/composerKeys.mjs');
  assert.equal(shouldSendOnKeyDown(enter({ shiftKey: true })), false);
  assert.equal(shouldSendOnKeyDown(enter({ key: 'a' })), false);
});
