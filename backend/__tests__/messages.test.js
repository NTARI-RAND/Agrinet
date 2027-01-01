const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { randomUUID } = require('node:crypto');
const Message = require('../models/message');
const controller = require('../controllers/communication_controller');
const openAIResponder = require('../services/openAIResponder');

test('sendMessage stores and listMessages retrieves', async () => {
  const store = [];
  const mockClient = {
    put: ({ Item }) => ({ promise: async () => { store.push(Item); } }),
    query: ({ ExpressionAttributeValues }) => ({
      promise: async () => ({ Items: store.filter(i => i.conversationId === ExpressionAttributeValues[':cid']) }),
    }),
    batchWrite: () => ({ promise: async () => {} }),
  };
  Message.setDocClient(mockClient);
  const msg = await Message.sendMessage('c1', { from: 'u1', to: 'u2', content: 'hello' });
  assert.ok(msg.id);
  const list = await Message.listMessages('c1');
  assert.strictEqual(list[0].content, 'hello');
});

// 25 messages whose IDs run opposite to their send times. Messages 23 and 24
// share a timestamp. Storage returns ID order across two pages, as DynamoDB does
// for a partition sorted by ID, so the newest messages span both pages.
function storedHistory() {
  const sent = Array.from({ length: 25 }, (_, i) => ({
    id: `m${String(99 - i).padStart(2, '0')}`,
    conversationId: 'c1',
    from: i % 2 ? 'ai' : 'user',
    content: `message ${i}`,
    timestamp: new Date(Date.UTC(2025, 0, 1, 0, i === 24 ? 23 : i)).toISOString(),
  }));
  const stored = [...sent].sort((a, b) => (a.id < b.id ? -1 : 1));
  const client = {
    put: ({ Item }) => ({ promise: async () => { stored.push(Item); } }),
    query: ({ ExclusiveStartKey }) => ({
      promise: async () => (ExclusiveStartKey
        ? { Items: stored.slice(10) }
        : { Items: stored.slice(0, 10), LastEvaluatedKey: { conversationId: 'c1', id: stored[9].id } }),
    }),
  };
  // Tied messages keep storage's ID order, so message 24 (m75) precedes message 23 (m76).
  const expected = [...sent.slice(0, 23), sent[24], sent[23]].map(message => message.content);
  return { client, expected };
}

test('the history endpoint returns every message in sent order', async () => {
  const { client, expected } = storedHistory();
  Message.setDocClient(client);
  let body;
  await controller.listMessages({ params: { conversationId: 'c1' } }, { json: value => { body = value; } });
  assert.deepStrictEqual(body.map(message => message.content), expected);
});

test('the responder receives the latest 20 messages in sent order', async (t) => {
  const { client, expected } = storedHistory();
  Message.setDocClient(client);
  let history, current;
  t.mock.method(openAIResponder, 'generateResponse', async ({ chatHistory, message }) => {
    history = chatHistory;
    current = message;
    return null;
  });
  const res = { status() { return this; }, json() {} };
  await controller.sendMessage({
    params: { conversationId: 'c1' },
    body: { from: 'user', content: 'newest question' },
  }, res);
  // The responder appends the current message itself, for 20 turns in all.
  assert.deepStrictEqual(history.map(message => message.content), expected.slice(-19));
  assert.strictEqual(current.content, 'newest question');
});

test('attachment names cannot overwrite files outside uploads', async (t) => {
  const targetName = `upload-sentinel-${randomUUID()}.txt`;
  const target = path.join(__dirname, '..', targetName);
  fs.writeFileSync(target, 'keep existing content');
  t.after(() => fs.rmSync(target, { force: true }));
  Message.setDocClient({ put: () => ({ promise: async () => ({}) }) });

  const msg = await Message.sendMessage('c1', {
    from: 'u1',
    file: {
      name: `/../../${targetName}`,
      data: Buffer.from('uploaded content').toString('base64'),
      type: 'text/plain',
    },
  });
  const storedPath = path.join(__dirname, '..', msg.file.path);
  t.after(() => fs.rmSync(storedPath, { force: true }));

  assert.strictEqual(fs.readFileSync(target, 'utf8'), 'keep existing content');
  assert.strictEqual(path.dirname(storedPath), path.join(__dirname, '../uploads'));
  assert.strictEqual(fs.readFileSync(storedPath, 'utf8'), 'uploaded content');
  assert.strictEqual(msg.file.originalname, `/../../${targetName}`);
  assert.strictEqual(msg.file.mimetype, 'text/plain');
});

test('an existing attachment is never overwritten or persisted on a filename collision', async (t) => {
  const writeFileSync = fs.writeFileSync;
  let target;
  let persisted = false;
  Message.setDocClient({ put: () => ({ promise: async () => { persisted = true; } }) });
  t.mock.method(fs, 'writeFileSync', (filename, data, options) => {
    target = filename;
    writeFileSync(filename, 'existing attachment');
    return writeFileSync(filename, data, options);
  });
  t.after(() => { if (target) fs.rmSync(target, { force: true }); });

  await assert.rejects(Message.sendMessage('c1', {
    file: { name: 'report.txt', data: Buffer.from('replacement').toString('base64') },
  }), { code: 'EEXIST' });
  assert.strictEqual(fs.readFileSync(target, 'utf8'), 'existing attachment');
  assert.strictEqual(persisted, false);
});

for (const targetExists of [true, false]) {
  test(`an attachment cannot follow a ${targetExists ? 'live' : 'dangling'} symlink`, async t => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'agrinet-upload-target-'));
    const outside = path.join(directory, 'outside.txt');
    if (targetExists) fs.writeFileSync(outside, 'untouched outside bytes');
    let destination;
    let persisted = false;
    t.after(() => {
      try {
        // rmSync leaves dangling links behind on Node 24.
        if (destination) fs.unlinkSync(destination);
      } finally {
        fs.rmSync(directory, { recursive: true, force: true });
      }
    });
    try {
      fs.symlinkSync(outside, path.join(directory, 'probe'));
    } catch (error) {
      if (['EPERM', 'EACCES'].includes(error.code)) {
        t.skip('symlinks not permitted here');
        return;
      }
      throw error;
    }
    Message.setDocClient({ put: () => ({ promise: async () => { persisted = true; } }) });
    const writeFileSync = fs.writeFileSync;
    // Simulate a pre-existing destination link, then perform the real write.
    t.mock.method(fs, 'writeFileSync', (filename, data, options) => {
      destination = filename;
      fs.symlinkSync(outside, filename);
      return writeFileSync(filename, data, options);
    });

    await assert.rejects(Message.sendMessage('owned-chat', {
      file: { name: 'report.txt', data: Buffer.from('replacement').toString('base64') },
    }), { code: 'EEXIST' });
    assert.strictEqual(fs.lstatSync(destination).isSymbolicLink(), true);
    if (targetExists) assert.strictEqual(fs.readFileSync(outside, 'utf8'), 'untouched outside bytes');
    else assert.strictEqual(fs.existsSync(outside), false);
    assert.strictEqual(persisted, false);
  });
}
