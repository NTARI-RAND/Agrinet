const { test } = require('node:test');
const assert = require('node:assert/strict');

// The server stores a message under its own ID, returns it on the stream at
// once, and answers the request only when the reply is ready.
const message = { id: 's1', conversationId: 'c1', from: 'user', content: 'When do I water?', timestamp: '2026-12-30T18:00:00.000Z' };
const reply = { id: 'r1', conversationId: 'c1', from: 'ai', content: 'Early morning.', timestamp: '2026-12-30T18:00:02.000Z' };
const waiting = { messages: [], currentConversation: { id: 'c1' }, aiThinking: true };
const onStream = (item) => ({ type: 'UPSERT_MESSAGE', message: item });
const finished = { type: 'SEND_FINISHED', conversationId: 'c1', message, reply };

async function run(actions, state = waiting) {
  const { reducer } = await import('./src/chatReducer.mjs');
  return actions.reduce(reducer, state);
}

test('a sent message and its reply appear once, whichever way they arrive first', async () => {
  for (const actions of [
    [onStream(message), onStream(reply), finished],
    [onStream(message), finished, onStream(reply)],
    [finished, onStream(message), onStream(reply)],
    [finished],
  ]) {
    const state = await run(actions);
    assert.deepEqual(state.messages, [message, reply]);
    assert.equal(state.aiThinking, false);
  }
});

test('the wait for a reply lasts until the reply arrives', async () => {
  const echoed = await run([onStream(message)]);
  assert.equal(echoed.aiThinking, true);
  assert.equal((await run([onStream(reply)], echoed)).aiThinking, false);
});

test('a failed send ends the wait and adds nothing', async () => {
  const state = await run([{ type: 'SEND_FINISHED', conversationId: 'c1', message: undefined, reply: undefined }]);
  assert.deepEqual(state.messages, []);
  assert.equal(state.aiThinking, false);
});

test('a send that finishes after another conversation is opened leaves that one alone', async () => {
  const other = { messages: [{ id: 'x' }], currentConversation: { id: 'c2' }, aiThinking: true };
  assert.equal(await run([finished], other), other);
  const none = { messages: [], currentConversation: null, aiThinking: false };
  assert.equal(await run([finished], none), none);
});

test('tokens that arrive after the finished reply are not added again', async () => {
  const state = await run([finished, { type: 'APPEND_MESSAGE_CONTENT', id: 'r1', content: 'Early ' }]);
  assert.equal(state.messages[1].content, 'Early morning.');
});
