const { test } = require('node:test');
const assert = require('node:assert/strict');

const file = { name: 'soil.csv', type: 'text/csv' };
const message = { id: 'm1', text: 'see attached', timestamp: 1 };

test('a loaded attachment is sent with the message', async () => {
  const { selectAttachment, attachmentLoaded, buildMessagePayload } = await import('./src/composerAttachment.mjs');
  const attachment = attachmentLoaded(selectAttachment(file), 'c29pbA==');
  assert.deepEqual(buildMessagePayload({ ...message, attachment }), {
    id: 'm1', from: 'user', to: 'assistant', content: 'see attached', type: 'file', timestamp: 1,
    file: { name: 'soil.csv', type: 'text/csv', data: 'c29pbA==' },
  });
});

test('removing an attachment sends the written note as text only', async () => {
  const { selectAttachment, attachmentLoaded, removeAttachment, buildMessagePayload } = await import('./src/composerAttachment.mjs');
  const attachment = removeAttachment(attachmentLoaded(selectAttachment(file), 'c29pbA=='));
  assert.deepEqual(buildMessagePayload({ ...message, attachment }), {
    id: 'm1', from: 'user', to: 'assistant', content: 'see attached', type: 'text', timestamp: 1,
  });
});

test('the same file can be attached again after removal', async () => {
  const { selectAttachment, attachmentLoaded, removeAttachment, buildMessagePayload } = await import('./src/composerAttachment.mjs');
  const removed = removeAttachment(attachmentLoaded(selectAttachment(file), 'c29pbA=='));
  const attachment = attachmentLoaded(selectAttachment(file), 'c29pbA==');
  assert.equal(buildMessagePayload({ ...message, attachment }).file.data, 'c29pbA==');
});
