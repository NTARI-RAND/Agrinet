const jwt = require('jsonwebtoken');
const mockConversations = new Map();
let mockCleanupFailure = false;
let mockHoldRead;
jest.mock('../lib/dynamodbClient', () => ({
  get: ({ Key }) => ({ promise: async () => {
    const Item = mockConversations.get(Key.id);
    const hold = mockHoldRead;
    mockHoldRead = undefined;
    if (hold) { hold.started(); await hold.wait; }
    return { Item };
  } }),
  delete: ({ Key }) => ({ promise: async () => { mockConversations.delete(Key.id); return {}; } }),
  query: () => ({ promise: async () => {
    if (mockCleanupFailure) throw new Error('fixture cleanup failure');
    return { Items: [] };
  } }),
}));
jest.mock('../bull/pingJobs', () => ({ addPingJob: jest.fn() }));
jest.mock('../bull/smsQueue', () => ({ enqueueSms: jest.fn() }));
jest.mock('../federation/federationSyncJob', () => jest.fn());

describe('production conversation SSE boundary', () => {
  const originalEnv = { ...process.env };
  const originalGlobals = Object.fromEntries(['broadcast', 'emitToken', 'emitMessage'].map(key => [key, global[key]]));
  let server;
  let base;
  const controllers = [];
  const bearer = (userId, seconds = 60) => `Bearer ${jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: seconds })}`;
  async function open(path, headers = {}) {
    const controller = new AbortController();
    controllers.push(controller);
    return fetch(base + path, { headers, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]) });
  }
  beforeAll(async () => {
    process.env.MINIMAL_SERVER = 'false';
    process.env.JWT_SECRET = 'stream-fixture-secret';
    process.env.API_KEY = 'stream-fixture-key';
    process.env.CORS_ALLOWED_ORIGINS = 'https://chat.example.test';
    ({ server } = require('../server'));
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${server.address().port}`;
  });
  beforeEach(() => {
    mockCleanupFailure = false;
    mockHoldRead = undefined;
    mockConversations.clear();
    mockConversations.set('mine', { id: 'mine', ownerId: 'alice' });
    mockConversations.set('foreign', { id: 'foreign', ownerId: 'bob' });
    mockConversations.set('legacy', { id: 'legacy' });
  });
  afterEach(() => { for (const controller of controllers.splice(0)) controller.abort(); });
  afterAll(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    process.env = originalEnv;
    for (const [key, value] of Object.entries(originalGlobals)) {
      if (value === undefined) delete global[key]; else global[key] = value;
    }
  });

  test.each([
    ['anonymous', {}, ''],
    ['shared key', { 'x-api-key': 'stream-fixture-key' }, ''],
    ['invalid bearer and shared key', { Authorization: 'Bearer invalid', 'x-api-key': 'stream-fixture-key' }, ''],
    ['query key', {}, '?x-api-key=stream-fixture-key'],
  ])('rejects %s before opening stream headers', async (_name, headers, query) => {
    let response;
    try { response = await open('/stream/mine' + query, headers); } catch { response = { status: 'open stream', headers: new Headers() }; }
    expect(response.status).toBe(401);
    expect(response.headers.get('content-type')).not.toContain('text/event-stream');
  });
  test.each(['foreign', 'legacy', 'missing'])('conceals %s from an authenticated non-owner', async id => {
    let response;
    try { response = await open(`/stream/${id}`, { Authorization: bearer('alice') }); } catch { response = { status: 'open stream' }; }
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Not found' });
  });
  test('query bearer is not a substitute for an Authorization header', async () => {
    const token = bearer('alice').slice(7);
    let response;
    try { response = await open(`/stream/mine?access_token=${token}`); } catch { response = { status: 'open stream' }; }
    expect(response.status).toBe(401);
  });
  test('retires the unrestricted global feed rather than exposing transaction events to every account', async () => {
    const response = await open('/events', { Authorization: bearer('alice') });
    expect(response.status).toBe(410);
    expect(response.headers.get('content-type')).not.toContain('text/event-stream');
  });
  test('owner receives only conversation-scoped events and deletion ends the stream', async () => {
    const response = await open('/stream/mine', { Authorization: bearer('alice') });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('no-store');
    const reader = response.body.getReader();
    global.emitMessage('foreign', { content: 'Bobs secret' });
    global.emitMessage('mine', { content: 'Alice answer' });
    const chunk = new TextDecoder().decode((await reader.read()).value);
    expect(chunk).toContain('Alice answer');
    expect(chunk).not.toContain('Bobs secret');
    const deletion = await fetch(base + '/conversations/mine', { method: 'DELETE', headers: { Authorization: bearer('alice') } });
    expect(deletion.status).toBe(204);
    await expect(reader.read()).rejects.toMatchObject({ name: 'TypeError' });
  });
  test('a connection closes when its account token expires', async () => {
    const response = await open('/stream/mine', { Authorization: `Bearer ${jwt.sign({ userId: 'alice', exp: Math.ceil(Date.now() / 1000) + 1 }, process.env.JWT_SECRET)}` });
    expect(response.status).toBe(200);
    await expect(response.body.getReader().read()).rejects.toMatchObject({ name: 'TypeError' });
    expect((await open('/stream/mine', { Authorization: bearer('alice', -1) })).status).toBe(401);
  });

  test('failed message cleanup preserves ownership for retry and committed deletion closes streams', async () => {
    const response = await open('/stream/mine', { Authorization: bearer('alice') });
    const reader = response.body.getReader();
    mockCleanupFailure = true;
    const expectedError = jest.spyOn(console, 'error').mockImplementation(() => {});
    const deletion = await fetch(base + '/conversations/mine', { method: 'DELETE', headers: { Authorization: bearer('alice') } });
    expectedError.mockRestore();
    expect(deletion.status).toBe(500);
    expect(mockConversations.has('mine')).toBe(true);
    mockCleanupFailure = false;
    const retry = await fetch(base + '/conversations/mine', { method: 'DELETE', headers: { Authorization: bearer('alice') } });
    expect(retry.status).toBe(204);
    expect(mockConversations.has('mine')).toBe(false);
    await expect(reader.read()).rejects.toMatchObject({ name: 'TypeError' });
  });

  test('deletion revokes a stream whose ownership lookup is still in flight', async () => {
    let release;
    let started;
    const reading = new Promise(resolve => { started = resolve; });
    mockHoldRead = { started, wait: new Promise(resolve => { release = resolve; }) };
    const pending = open('/stream/mine', { Authorization: bearer('alice') });
    await reading;
    const deletion = await fetch(base + '/conversations/mine', { method: 'DELETE', headers: { Authorization: bearer('alice') } });
    expect(deletion.status).toBe(204);
    release();
    const response = await pending;
    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')).not.toContain('text/event-stream');
  });
  test('retired global feed returns 410 without account credentials', async () => {
    const response = await open('/events');
    expect(response.status).toBe(410);
  });
  test('stream preflight permits Authorization only for configured origins', async () => {
    const preflight = origin => fetch(base + '/stream/mine', {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'authorization',
      },
    });
    const allowed = await preflight('https://chat.example.test');
    expect(allowed.status).toBe(204);
    expect(allowed.headers.get('access-control-allow-origin')).toBe('https://chat.example.test');
    expect(allowed.headers.get('access-control-allow-headers').toLowerCase()).toContain('authorization');
    const denied = await preflight('https://elsewhere.example.test');
    expect(denied.headers.get('access-control-allow-origin')).toBeNull();
  });
  test('production stream route shares reservations and reuses released capacity', async () => {
    const { EventEmitter } = require('node:events');
    const { createConcurrentStreamLimit } = require('../middleware/streamConcurrency');
    const reserve = createConcurrentStreamLimit({ maximum: 5 });
    const userId = 'shared-capacity-owner';
    mockConversations.set('capacity-room', { id: 'capacity-room', ownerId: userId });
    const held = Array.from({ length: 5 }, () => new EventEmitter());
    try {
      for (const res of held) {
        await reserve({ user: { userId, exp: Math.ceil(Date.now() / 1000) + 60 } }, res, () => {});
      }
      const blocked = await open('/stream/capacity-room', { Authorization: bearer(userId) });
      expect(blocked.status).toBe(429);
      held[0].emit('close');
      await new Promise(resolve => setImmediate(resolve));
      const admitted = await open('/stream/capacity-room', { Authorization: bearer(userId) });
      expect(admitted.status).toBe(200);
      expect(admitted.headers.get('content-type')).toContain('text/event-stream');
    } finally {
      for (const res of held) res.emit('close');
    }
  });
  test('a stream at its buffered output limit disconnects and frees capacity', async () => {
    const headers = { Authorization: bearer('buffer-limit-owner') };
    const room = '/stream/buffer-limit-room';
    mockConversations.set('buffer-limit-room', { id: 'buffer-limit-room', ownerId: 'buffer-limit-owner' });
    server.prependOnceListener('request', (_req, res) => {
      // Model an already-buffered response without depending on socket timing.
      Object.defineProperty(res, 'writableLength', { value: 4 * 1024 * 1024 });
    });
    const slow = (await open(room, headers)).body.getReader();
    const healthy = (await open(room, headers)).body.getReader();
    for (let i = 0; i < 3; i++) expect((await open(room, headers)).status).toBe(200);
    expect((await open(room, headers)).status).toBe(429);

    global.emitMessage('buffer-limit-room', { content: 'next message' });
    await expect(slow.read()).rejects.toMatchObject({ name: 'TypeError' });
    const { value } = await healthy.read();
    expect(new TextDecoder().decode(value)).toContain('next message');
    expect((await open(room, headers)).status).toBe(200);
  });
  test('queued stream output counts UTF-8 bytes', async () => {
    let output;
    server.prependOnceListener('request', (_req, res) => { output = res; });
    const response = await open('/stream/mine', { Authorization: bearer('alice') });
    expect(response.status).toBe(200);

    const socket = output.socket;
    socket.cork();
    try {
      const before = output.writableLength;
      global.emitMessage('mine', { content: 'abc' });
      const afterAscii = output.writableLength;
      global.emitMessage('mine', { content: 'こんにちは' });
      const afterJapanese = output.writableLength;
      // Both HTTP chunks have two hexadecimal length digits, so overhead is equal.
      expect(afterJapanese - afterAscii).toBe(afterAscii - before + 12);
    } finally {
      socket.uncork();
    }
  });
  test.each(['token expiry', 'committed deletion', 'event after expiry'])(
    '%s disconnects a ready stream with buffered output',
    async reason => {
      const expiresAt = Math.ceil(Date.now() / 1000) + (reason === 'token expiry' ? 1 : 60);
      const token = jwt.sign({ userId: 'alice', exp: expiresAt }, process.env.JWT_SECRET);
      server.prependOnceListener('request', (_req, res) => {
        // Model queued output without depending on socket timing.
        Object.defineProperty(res, 'writableLength', { value: 1 });
      });
      const response = await open('/stream/mine', { Authorization: `Bearer ${token}` });
      expect(response.status).toBe(200);
      const reader = response.body.getReader();

      if (reason === 'committed deletion') {
        const deletion = await fetch(base + '/conversations/mine', {
          method: 'DELETE',
          headers: { Authorization: bearer('alice') },
        });
        expect(deletion.status).toBe(204);
      } else if (reason === 'event after expiry') {
        // Exercise the emission guard before the expiry timer can run.
        const clock = jest.spyOn(Date, 'now').mockReturnValue(expiresAt * 1000);
        try {
          global.emitMessage('mine', { content: 'post-expiry message' });
        } finally {
          clock.mockRestore();
        }
      }

      await expect(reader.read()).rejects.toMatchObject({ name: 'TypeError' });
    },
  );
  test('stream opening requests have an account budget before ownership reads', async () => {
    const auth = { Authorization: bearer('stream-rate-fixture') };
    const first = await open('/stream/missing', auth);
    expect(first.status).toBe(404);
    expect(first.headers.get('ratelimit-limit')).not.toBeNull();
    const limit = Number(first.headers.get('ratelimit-limit'));
    for (let i = 1; i < limit; i++) expect((await open('/stream/missing', auth)).status).toBe(404);
    const blocked = await open('/stream/missing', auth);
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
    expect((await open('/stream/missing', { Authorization: bearer('other-stream-user') })).status).toBe(404);
  });

});
