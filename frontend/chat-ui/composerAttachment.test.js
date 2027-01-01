const { test } = require('node:test');
const assert = require('node:assert/strict');

const file = { name: 'soil.csv', type: 'text/csv' };
const message = { id: 'm1', text: 'see attached', timestamp: 1 };

test('a loaded attachment is sent with the message', async () => {
  const { selectAttachment, attachmentLoaded, buildMessagePayload } = await import('./src/composerAttachment.mjs');
  const attachment = attachmentLoaded(selectAttachment(file), file, 'c29pbA==');
  assert.deepEqual(buildMessagePayload({ ...message, attachment }), {
    id: 'm1', from: 'user', to: 'assistant', content: 'see attached', type: 'file', timestamp: 1,
    file: { name: 'soil.csv', type: 'text/csv', data: 'c29pbA==' },
  });
});

test('removing an attachment sends the written note as text only', async () => {
  const { selectAttachment, attachmentLoaded, removeAttachment, buildMessagePayload } = await import('./src/composerAttachment.mjs');
  const attachment = removeAttachment(attachmentLoaded(selectAttachment(file), file, 'c29pbA=='));
  assert.deepEqual(buildMessagePayload({ ...message, attachment }), {
    id: 'm1', from: 'user', to: 'assistant', content: 'see attached', type: 'text', timestamp: 1,
  });
});

test('the same file can be attached again after removal', async () => {
  const { selectAttachment, attachmentLoaded, removeAttachment, buildMessagePayload } = await import('./src/composerAttachment.mjs');
  const removed = removeAttachment(attachmentLoaded(selectAttachment(file), file, 'c29pbA=='));
  const attachment = attachmentLoaded(selectAttachment(file), file, 'c29pbA==');
  assert.equal(buildMessagePayload({ ...message, attachment }).file.data, 'c29pbA==');
});

test('a read that finishes after its file was removed cannot supply the next file\'s contents', async () => {
  const { selectAttachment, attachmentLoaded, removeAttachment, buildMessagePayload } = await import('./src/composerAttachment.mjs');
  const next = { name: 'harvest.csv', type: 'text/csv' };
  const removed = removeAttachment(selectAttachment(file));
  assert.equal(attachmentLoaded(removed, file, 'c29pbA==').file, null);

  let attachment = attachmentLoaded(selectAttachment(next), next, 'aGFydmVzdA==');
  attachment = attachmentLoaded(attachment, file, 'c29pbA==');
  assert.deepEqual(buildMessagePayload({ ...message, attachment }).file,
    { name: 'harvest.csv', type: 'text/csv', data: 'aGFydmVzdA==' });
});

test('a late read of an earlier pick is ignored even when both files share a name', async () => {
  const { selectAttachment, attachmentLoaded } = await import('./src/composerAttachment.mjs');
  const again = { ...file };
  assert.equal(attachmentLoaded(selectAttachment(again), file, 'b2xk').data, '');
  assert.equal(attachmentLoaded(selectAttachment(again), again, 'bmV3').data, 'bmV3');
});
