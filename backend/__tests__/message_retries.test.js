const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID, createHash } = require('node:crypto');
const jwt = require('../utils/jwt');
const docClient = require('../lib/dynamodbClient');
const Message = require('../models/message');
const { setClient, resetClient } = require('../lib/openaiClient');

// Only the external DynamoDB boundary is replaced. Real routes, auth,
// controller, message persistence and AI streaming run in these tests.
function memoryDatabase() {
  const tables = new Map();
  const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  const table = name => {
    if (!tables.has(name)) tables.set(name, new Map());
    return tables.get(name);
  };
  const key = item => JSON.stringify([item.conversationId || null, item.id]);
  const conditionalError = () => Object.assign(new Error('condition failed'), { code: 'ConditionalCheckFailedException' });
  return {
    tables,
    put: params => ({ promise: async () => {
      const rows = table(params.TableName);
      if (params.TableName === 'MessageSends') {
        assert.equal(params.ConditionExpression, 'attribute_not_exists(id)');
        if (rows.has(key(params.Item))) throw conditionalError();
      }
      rows.set(key(params.Item), clone(params.Item));
      return {};
    } }),
    get: params => ({ promise: async () => {
      if (params.TableName === 'MessageSends') assert.equal(params.ConsistentRead, true);
      return { Item: clone(table(params.TableName).get(key(params.Key))) };
    } }),
    update: params => ({ promise: async () => {
      const row = table(params.TableName).get(key(params.Key));
      const values = params.ExpressionAttributeValues;
      assert.equal(params.ConditionExpression, '#state = :processing AND fingerprint = :fingerprint');
      if (!row || row.state !== values[':processing'] || row.fingerprint !== values[':fingerprint']) throw conditionalError();
      row.state = values[':complete'];
      row.outcome = clone(values[':outcome']);
      row.completedAt = values[':completedAt'];
      return {};
    } }),
    query: params => ({ promise: async () => ({ Items: [...table(params.TableName).values()]
      .filter(row => row.conversationId === params.ExpressionAttributeValues[':cid']).map(clone) }) }),
    batchWrite: params => ({ promise: async () => {
      for (const [name, writes] of Object.entries(params.RequestItems)) {
        for (const { DeleteRequest } of writes) table(name).delete(key(DeleteRequest.Key));
      }
      return {};
    } }),
  };
}

let db, app, originalClient, originalEnv, aiCalls, emitted;
const payload = { from: 'user', to: 'ai', content: 'When should I plant tomatoes?', type: 'text' };

function makeApp() {
  const instance = express();
  instance.use(express.json());
  instance.use('/messages', require('../routes/communicationRoutes'));
  return instance;
}

function send({ key = 'send-1', body = payload, user = 'grower-1', conversation = 'conversation-1', apiKey } = {}) {
  let pending = request(app).post(`/messages/${conversation}`);
  if (apiKey) pending = pending.set('X-API-Key', apiKey);
  else pending = pending.set('Authorization', `Bearer ${jwt.sign({ userId: user }, process.env.JWT_SECRET)}`);
  if (key !== undefined && key !== null) pending = pending.set('Idempotency-Key', key);
  return pending.send(body);
}

function messages() { return [...(db.tables.get('Messages')?.values() || [])]; }

beforeEach(() => {
  originalEnv = { JWT_SECRET: process.env.JWT_SECRET, API_KEY: process.env.API_KEY,
    MESSAGE_SEND_FINGERPRINT_SECRET: process.env.MESSAGE_SEND_FINGERPRINT_SECRET };
  delete process.env.MESSAGE_SEND_FINGERPRINT_SECRET;
  process.env.JWT_SECRET = 'test-only-message-retry-secret';
  process.env.API_KEY = 'test-only-api-key';
  db = memoryDatabase();
  db.tables.set('Conversations', new Map([
    ['conversation-1', 'grower-1'], ['conversation-2', 'grower-2'], ['conversation-3', 'grower-1'],
  ].map(([id, ownerId]) => [JSON.stringify([null, id]), { id, ownerId }])));
  originalClient = { ...docClient };
  Object.assign(docClient, db);
  Message.setDocClient(docClient);
  aiCalls = 0;
  emitted = [];
  global.emitMessage = (conversation, message) => emitted.push({ conversation, message });
  setClient({ chat: { completions: { create: async () => {
    aiCalls++;
    return (async function* () { yield { choices: [{ delta: { content: 'Plant after the last frost.' } }] }; })();
  } } } });
  app = makeApp();
});

afterEach(() => {
  Object.assign(docClient, originalClient);
  Message.setDocClient(docClient);
  resetClient();
  delete global.emitMessage;
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});

test('retries return the original message and AI reply without repeating side effects', async () => {
  const first = await send();
  const retry = await send();
  assert.equal(first.status, 201);
  assert.equal(retry.status, 201);
  assert.deepEqual(retry.body, first.body);
  assert.equal(messages().length, 2);
  assert.equal(aiCalls, 1);
  assert.equal(emitted.length, 2);
});

test('reusing a key with different content conflicts without creating another message', async () => {
  const first = await send();
  const changed = await send({ body: { ...payload, content: 'A different question' } });
  assert.equal(first.status, 201);
  assert.equal(changed.status, 409);
  assert.equal(changed.body.code, 'idempotency_key_conflict');
  assert.equal(messages().length, 2);
  assert.equal(aiCalls, 1);
});

test('keys are isolated by authenticated caller and conversation, never by body.from', async () => {
  const first = await send();
  const otherUser = await send({ user: 'grower-2', conversation: 'conversation-2' });
  const otherConversation = await send({ conversation: 'conversation-3' });
  assert.equal(otherUser.status, 201);
  assert.equal(otherConversation.status, 201);
  assert.notEqual(otherUser.body.message.id, first.body.message.id);
  assert.notEqual(otherConversation.body.message.id, first.body.message.id);
  assert.deepEqual((await send()).body, first.body);
  assert.equal(messages().length, 6);
});

test('requests without a key keep the existing new-send behavior', async () => {
  const first = await send({ key: null });
  const next = await send({ key: null });
  assert.equal(first.status, 201);
  assert.equal(next.status, 201);
  assert.notEqual(first.body.message.id, next.body.message.id);
  assert.equal(messages().length, 4);
});

test('invalid keys are rejected before persistence or AI work', async () => {
  for (const key of ['', 'key with spaces', 'x'.repeat(129)]) {
    const result = await send({ key });
    assert.equal(result.status, 400);
  }
  assert.equal(messages().length, 0);
  assert.equal(aiCalls, 0);
});

test('parallel JWT retries cannot acquire a second send while the first AI response is running', { timeout: 5000 }, async () => {
  let started, finish;
  const running = new Promise(resolve => { started = resolve; });
  const release = new Promise(resolve => { finish = resolve; });
  setClient({ chat: { completions: { create: async () => {
    aiCalls++;
    started();
    await release;
    return (async function* () { yield { choices: [{ delta: { content: 'Ready' } }] }; })();
  } } } });
  const first = send().then(response => response);
  await running;
  const racing = await Promise.all(Array.from({ length: 8 }, () => send())).finally(finish);
  const done = await first;
  assert.ok(racing.every(response => response.status === 409 && response.body.code === 'message_send_pending'));
  assert.deepEqual((await send()).body, done.body);
  assert.equal(messages().length, 2);
  assert.equal(aiCalls, 1);
  assert.equal(emitted.length, 2);
});

test('shared API-key-only callers are rejected before message or AI work', async () => {
  const response = await send({ apiKey: process.env.API_KEY });
  assert.equal(response.status, 401);
  assert.equal(response.body.error, 'Account bearer token required');
  assert.equal(messages().length, 0);
  assert.equal(aiCalls, 0);
});

test('completed receipts survive reloading the request handler', async () => {
  const first = await send();
  for (const name of ['../services/retrySafeMessage', '../models/messageSend', '../controllers/communication_controller', '../routes/communicationRoutes']) {
    delete require.cache[require.resolve(name)];
  }
  app = makeApp();
  assert.deepEqual((await send()).body, first.body);
  assert.equal(messages().length, 2);
  assert.equal(aiCalls, 1);
});

test('omitting the default type or reordering JSON fields still replays the same send', async () => {
  const first = await send();
  const retry = await send({ body: { content: payload.content, to: 'ai', from: 'user' } });
  assert.deepEqual(retry.body, first.body);
  assert.equal(aiCalls, 1);
});

test('changing sender label, recipient, type or attachment conflicts, without rerunning work', async () => {
  await send();
  for (const changed of [{ from: 'farmer' }, { to: 'another' }, { type: 'file' },
    { file: { name: 'note.txt', type: 'text/plain', data: 'aGVsbG8=' } }]) {
    const result = await send({ body: { ...payload, ...changed } });
    assert.equal(result.status, 409);
    assert.equal(result.body.code, 'idempotency_key_conflict');
  }
  assert.equal(messages().length, 2);
  assert.equal(aiCalls, 1);
});

test('an invalid API-key header cannot alter a verified JWT retry scope', async () => {
  const first = await send();
  const retry = await request(app).post('/messages/conversation-1')
    .set('Authorization', `Bearer ${jwt.sign({ userId: 'grower-1' }, process.env.JWT_SECRET)}`)
    .set('X-API-Key', 'invalid-api-key')
    .set('Idempotency-Key', 'send-1').send(payload);
  assert.equal(retry.status, 201);
  assert.deepEqual(retry.body, first.body);
  assert.equal(aiCalls, 1);
});

test('authentication failures and JWTs without a stable user ID create no receipts', async () => {
  assert.equal((await request(app).post('/messages/conversation-1').set('Idempotency-Key', 'key').send(payload)).status, 401);
  const noIdentity = await request(app).post('/messages/conversation-1')
    .set('Authorization', `Bearer ${jwt.sign({ role: 'member' }, process.env.JWT_SECRET)}`)
    .set('Idempotency-Key', 'key').send(payload);
  assert.equal(noIdentity.status, 401);
  assert.equal(messages().length, 0);
  assert.equal(db.tables.get('MessageSends')?.size || 0, 0);
});

test('deleting a conversation never lets an old retry resurrect its messages or retained narrative', async () => {
  await send();
  await Message.removeByConversation('conversation-1');
  const retry = await send();
  assert.equal(retry.status, 410);
  assert.equal(retry.body.code, 'message_send_removed');
  assert.equal(messages().length, 0);
  const receipts = JSON.stringify([...(db.tables.get('MessageSends')?.values() || [])]);
  assert.ok(!receipts.includes(payload.content));
  assert.ok(!receipts.includes('Plant after the last frost.'));
  assert.ok(!receipts.includes('grower-1'));
  assert.ok(!receipts.includes('send-1'));
  assert.equal(aiCalls, 1);
});

test('a missing receipt table refuses keyed sends before any message or AI work', async () => {
  const put = docClient.put;
  docClient.put = params => params.TableName === 'MessageSends'
    ? { promise: async () => { throw Object.assign(new Error('missing table'), { code: 'ResourceNotFoundException' }); } }
    : put(params);
  const result = await send();
  assert.equal(result.status, 503);
  assert.equal(result.body.code, 'message_send_unavailable');
  assert.equal(messages().length, 0);
  assert.equal(aiCalls, 0);
  assert.equal((await send({ key: null })).status, 201);
});

test('an acknowledged message followed by a delivery failure is not sent again on retry', async () => {
  docClient.query = () => ({ promise: async () => { throw new Error('history storage unavailable'); } });
  const first = await send();
  const retry = await send();
  assert.equal(first.status, 500);
  assert.equal(first.body.code, 'message_send_failed');
  assert.equal(retry.status, 500);
  assert.deepEqual(retry.body, first.body);
  assert.equal(messages().length, 1);
  assert.equal(emitted.length, 1);
  assert.equal(aiCalls, 0);
});

test('failure to record completion leaves a durable pending receipt instead of rerunning AI', async () => {
  docClient.update = () => ({ promise: async () => { throw new Error('receipt update timeout'); } });
  const first = await send();
  const retry = await send();
  assert.equal(first.status, 201);
  assert.equal(first.headers['idempotency-status'], 'unrecorded');
  assert.equal(first.body.message.id, messages()[0].id);
  assert.equal(retry.status, 409);
  assert.equal(retry.body.code, 'message_send_pending');
  assert.equal(messages().length, 2);
  assert.equal(aiCalls, 1);
});

test('attachment retries reuse one file and do not call an AI responder', async (t) => {
  const filename = `retry-${randomUUID()}.txt`;
  const uploads = path.join(__dirname, '../uploads');
  const written = [];
  const writeFile = fs.writeFileSync;
  t.mock.method(fs, 'writeFileSync', (file, ...args) => {
    const result = writeFile(file, ...args);
    if (path.dirname(file) === uploads) written.push(file);
    return result;
  });
  t.after(() => { for (const file of written) fs.rmSync(file, { force: true }); });
  const body = { from: 'user', to: 'buyer', type: 'file',
    file: { name: filename, type: 'text/plain', data: Buffer.from('Pickup instructions').toString('base64') } };
  const first = await send({ body });
  const replay = await send({ body });
  assert.equal(first.status, 201);
  assert.deepEqual(replay.body, first.body);
  assert.equal(fs.readFileSync(path.join(__dirname, '..', first.body.message.file.path), 'utf8'), 'Pickup instructions');
  assert.equal(written.length, 1);
  assert.equal(messages().length, 1);
  assert.equal(aiCalls, 0);
});

test('a receipt-write timeout that actually committed never permits a duplicate send', async () => {
  const put = docClient.put;
  let loseAck = true;
  docClient.put = params => ({ promise: async () => {
    const result = await put(params).promise();
    if (params.TableName === 'MessageSends' && loseAck) {
      loseAck = false;
      throw new Error('acknowledgment lost after commit');
    }
    return result;
  } });
  assert.equal((await send()).status, 503);
  const retry = await send();
  assert.equal(retry.status, 409);
  assert.equal(retry.body.code, 'message_send_pending');
  assert.equal(messages().length, 0);
  assert.equal(aiCalls, 0);
});

test('Agrinet-specific replies are also reused without rebroadcasting', async () => {
  const body = { ...payload, content: 'Explain the federation node layout' };
  const first = await send({ body });
  assert.equal(first.body.reply.from, 'agrinet');
  assert.deepEqual((await send({ body })).body, first.body);
  assert.equal(messages().length, 2);
  assert.equal(aiCalls, 0);
  assert.equal(emitted.length, 2);
});

test('browser preflight permits the idempotency header on the existing allowed origin', async () => {
  const priorMinimal = process.env.MINIMAL_SERVER;
  process.env.MINIMAL_SERVER = 'true';
  try {
    const { app: serverApp } = require('../server');
    const response = await request(serverApp).options('/messages/conversation-1')
      .set('Origin', 'https://www.ntari.org')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type,idempotency-key');
    assert.equal(response.status, 204);
    assert.ok(response.headers['access-control-allow-headers'].toLowerCase().split(',').includes('idempotency-key'));
  } finally {
    if (priorMinimal === undefined) delete process.env.MINIMAL_SERVER; else process.env.MINIMAL_SERVER = priorMinimal;
  }
});

test('new receipts store a keyed fingerprint and record claim and completion times', async () => {
  const response = await send();
  assert.equal(response.status, 201);
  const [receipt] = db.tables.get('MessageSends').values();
  const guessable = createHash('sha256').update(JSON.stringify({
    content: payload.content, from: payload.from, to: payload.to, type: payload.type,
  })).digest('hex');
  assert.match(receipt.fingerprint, /^hmac-sha256:[a-f0-9]{64}$/);
  assert.notEqual(receipt.fingerprint.split(':')[1], guessable);
  assert.ok(Number.isFinite(Date.parse(receipt.createdAt)));
  assert.ok(Date.parse(receipt.completedAt) >= Date.parse(receipt.createdAt));

  receipt.fingerprint = guessable;
  const legacy = await send();
  assert.deepEqual(legacy.body, response.body);
  assert.equal(aiCalls, 1);
});

test('a reordered attachment remains the same send but different bytes conflict', async (t) => {
  const filename = 'same-name.txt';
  const file = { name: filename, data: 'YWJj', type: 'text/plain' };
  const body = { from: 'user', type: 'file', file };
  const first = await send({ body });
  assert.equal(first.status, 201);
  t.after(() => fs.rmSync(path.join(__dirname, '..', first.body.message.file.path), { force: true }));
  assert.deepEqual((await send({ body: { ...body, file: { type: file.type, data: file.data, name: filename } } })).body, first.body);
  assert.equal((await send({ body: { ...body, file: { ...file, data: 'ZGVm' } } })).status, 409);
  assert.equal(messages().length, 1);
});

test('the OpenAI request includes prior Agrinet answers and exactly one current user turn', async () => {
  const history = [];
  setClient({ chat: { completions: { create: async ({ messages: turns }) => {
    history.push(...turns);
    return (async function* () { yield { choices: [{ delta: { content: 'Reply' } }] }; })();
  } } } });
  await Message.sendMessage('conversation-1', { from: 'agrinet', content: 'Earlier Agrinet answer' });
  assert.equal((await send()).status, 201);
  assert.deepEqual(history, [
    { role: 'assistant', content: 'Earlier Agrinet answer' },
    { role: 'user', content: payload.content },
  ]);
});

test('receipt failure logs a correlation ID without payloads, headers, or raw error text', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  docClient.put = () => ({ promise: async () => { throw new Error('private detail from storage'); } });
  assert.equal((await send()).status, 503);
  assert.equal(log.mock.callCount(), 1);
  const diagnostic = JSON.stringify(log.mock.calls[0].arguments);
  assert.match(diagnostic, /[a-f0-9]{64}/);
  assert.doesNotMatch(diagnostic, /private detail|When should|send-1|Authorization/);
});

function assertSecretChanged(response) {
  assert.equal(response.status, 409);
  assert.equal(response.body.code, 'idempotency_secret_changed');
  assert.doesNotMatch(response.body.error, /different message payload/);
}

test('a retry after JWT_SECRET changes reports the secret change, and works again once it is restored', async () => {
  const first = await send();
  const original = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'rotated-test-secret';
  assertSecretChanged(await send());
  assertSecretChanged(await send({ body: { ...payload, content: 'A different question' } }));
  assert.equal(messages().length, 2);
  assert.equal(aiCalls, 1);
  assert.equal((await send({ key: 'send-2' })).status, 201);

  process.env.JWT_SECRET = original;
  assert.deepEqual((await send()).body, first.body);
});

test('adding a dedicated fingerprint secret later reports the secret change', async () => {
  await send();
  process.env.MESSAGE_SEND_FINGERPRINT_SECRET = 'added-later';
  assertSecretChanged(await send());
  assert.equal(aiCalls, 1);
});

test('a dedicated fingerprint secret keeps retries working when JWT_SECRET changes', async () => {
  process.env.MESSAGE_SEND_FINGERPRINT_SECRET = 'dedicated';
  const first = await send();
  process.env.JWT_SECRET = 'rotated-test-secret';
  assert.deepEqual((await send()).body, first.body);
});

test('setting the dedicated secret to the current JWT_SECRET does not count as a change', async () => {
  const first = await send();
  process.env.MESSAGE_SEND_FINGERPRINT_SECRET = process.env.JWT_SECRET;
  assert.deepEqual((await send()).body, first.body);
});

test('receipts identify the secret by a short ID that does not contain it', async () => {
  await send();
  const [receipt] = db.tables.get('MessageSends').values();
  assert.match(receipt.secretId, /^[a-f0-9]{8}$/);
  const plainHash = createHash('sha256').update(process.env.JWT_SECRET).digest('hex');
  assert.ok(!plainHash.startsWith(receipt.secretId));
  assert.ok(!JSON.stringify(receipt).includes(process.env.JWT_SECRET));
});

test('unkeyed receipts from before keyed fingerprints still replay after the secret changes', async () => {
  const first = await send();
  const [receipt] = db.tables.get('MessageSends').values();
  receipt.fingerprint = createHash('sha256').update(JSON.stringify({
    content: payload.content, from: payload.from, to: payload.to, type: payload.type,
  })).digest('hex');
  delete receipt.secretId;
  process.env.JWT_SECRET = 'rotated-test-secret';
  assert.deepEqual((await send()).body, first.body);
});
