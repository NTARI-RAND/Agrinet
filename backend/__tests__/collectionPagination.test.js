const request = require('supertest');
const jwt = require('jsonwebtoken');
const mockTables = {};
let mockScans = [];
jest.mock('../lib/dynamodbClient', () => ({
  scan: params => ({ promise: async () => {
    mockScans.push(params);
    const rows = mockTables[params.TableName] || [];
    const start = params.ExclusiveStartKey ? rows.findIndex(row => row.id === params.ExclusiveStartKey.id) + 1 : 0;
    const evaluated = rows.slice(start, start + (params.Limit || rows.length));
    let Items = evaluated;
    const values = params.ExpressionAttributeValues || {};
    if (values[':ownerId']) Items = Items.filter(row => row.ownerId === values[':ownerId']);
    if (values[':locationType']) Items = Items.filter(row => row.locationType === values[':locationType']);
    if (values[':role']) Items = Items.filter(row => row.role === values[':role']);
    if (values[':location']) Items = Items.filter(row => row.location === values[':location'] && row.locationPrivacy === true);
    // Return complete records deliberately: response DTOs must also protect
    // against unexpected fields, independently of the database projection.
    return { Items, ...(start + evaluated.length < rows.length && {
      LastEvaluatedKey: { id: evaluated.at(-1).id },
    }) };
  } }),
}));
jest.mock('../bull/pingJobs', () => ({ addPingJob: jest.fn() }));
jest.mock('../bull/smsQueue', () => ({ enqueueSms: jest.fn() }));
jest.mock('../federation/federationSyncJob', () => jest.fn());

describe('bounded collection HTTP responses', () => {
  let app;
  const env = { ...process.env };
  const authorization = userId => `Bearer ${jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '2h' })}`;
  beforeAll(() => {
    process.env.MINIMAL_SERVER = 'false';
    process.env.JWT_SECRET = 'collection-test-secret';
    process.env.API_KEY = 'collection-operator-key';
    ({ app } = require('../server'));
  });
  afterAll(() => { process.env = env; });
  beforeEach(() => {
    mockScans = [];
    mockTables.Conversations = [
      { id: 'bobs-secret-id', ownerId: 'bob', title: 'private' },
      { id: 'mine-1', ownerId: 'alice', title: 'first' },
      { id: 'legacy', title: 'unowned' },
      { id: 'mine-2', ownerId: 'alice', title: 'second' },
    ];
    mockTables.Users = [
      { id: 'u1', username: 'grower', role: 'admin', locationType: 'farm', reputationScore: 99, reputationWeight: 1000, location: 'Town', locationPrivacy: false, password: 'hash', verificationCode: 'code', email: 'private@example.invalid', phone: 'private', coordinates: { lat: 1, long: 2 }, futureSecret: 'secret' },
      { id: 'u2', username: 'buyer', role: 'consumer', locationType: 'delivery', location: 'Town', locationPrivacy: true },
      { id: 'u3', username: 'seller', role: 'producer', locationType: 'production', location: 'Town', locationPrivacy: true },
    ];
  });

  async function collect(path, token) {
    const pages = [];
    let cursor;
    do {
      const result = await request(app).get(path + (cursor ? `&cursor=${encodeURIComponent(cursor)}` : '')).set('Authorization', token);
      expect(result.status).toBe(200);
      expect(result.headers['x-pagination']).toBe('cursor-v1');
      expect(result.headers['cache-control']).toContain('no-store');
      pages.push(result.body);
      cursor = result.headers['x-next-cursor'];
      expect(pages.length).toBeLessThan(10);
    } while (cursor);
    return pages;
  }

  test('conversation pages include empty filtered pages but never foreign or ownerless rows', async () => {
    const pages = await collect('/conversations?limit=1', authorization('alice'));
    expect(pages).toEqual([[], [{ id: 'mine-1', ownerId: 'alice', title: 'first' }], [], [{ id: 'mine-2', ownerId: 'alice', title: 'second' }]]);
    expect(mockScans).toHaveLength(4);
    expect(mockScans.every(scan => scan.Limit === 1 && scan.ExpressionAttributeValues[':ownerId'] === 'alice')).toBe(true);
  });

  test('user pages allowlist public fields and do not expose private location by filtering', async () => {
    const pages = await collect('/users?limit=1', authorization('alice'));
    expect(pages.flat()).toEqual([
      { id: 'u1', username: 'grower', locationType: 'farm' },
      { id: 'u2', username: 'buyer', locationType: 'delivery', location: 'Town' },
      { id: 'u3', username: 'seller', locationType: 'production', location: 'Town' },
    ]);
    mockScans = [];
    const filtered = await collect('/users?limit=1&location=Town', authorization('alice'));
    expect(filtered.flat().map(row => row.id)).toEqual(['u2', 'u3']);
    expect(filtered[0]).toEqual([]);
  });

  test('location-type discovery preserves empty pages and excludes scalar reputation and private location', async () => {
    const pages = await collect('/users?limit=1&locationType=production', authorization('alice'));
    expect(pages).toEqual([[], [], [{ id: 'u3', username: 'seller', locationType: 'production', location: 'Town' }]]);
    const privatePage = await collect('/users?limit=1&locationType=farm', authorization('alice'));
    expect(privatePage.flat()).toEqual([{ id: 'u1', username: 'grower', locationType: 'farm' }]);
  });

  test('obsolete role queries leave directory results and continuation unchanged', async () => {
    const token = authorization('alice');
    const first = await request(app).get('/users?limit=1').set('Authorization', token);
    expect(first.status).toBe(200);
    expect(first.headers['x-next-cursor']).toEqual(expect.any(String));

    const cursor = first.headers['x-next-cursor'];
    const normal = await request(app).get('/users?limit=1').query({ cursor }).set('Authorization', token);
    const obsolete = await request(app).get('/users?limit=1').query({ cursor, role: 'unused' }).set('Authorization', token);
    expect(normal.status).toBe(200);
    expect(obsolete.status).toBe(200);
    expect(obsolete.body).toEqual(normal.body);
  });

  test('location-type cursors cannot be reused with another or omitted filter', async () => {
    const token = authorization('alice');
    const first = await request(app).get('/users?limit=1&locationType=farm').set('Authorization', token);
    expect(first.status).toBe(200);
    const cursor = first.headers['x-next-cursor'];
    expect(typeof cursor).toBe('string');
    mockScans = [];
    for (const path of ['/users?limit=1&locationType=delivery', '/users?limit=1']) {
      const result = await request(app).get(path).query({ cursor }).set('Authorization', token);
      expect(result.status).toBe(400);
    }
    expect(mockScans).toHaveLength(0);
  });

  test('repeated and structured location-type filters fail before storage access', async () => {
    for (const suffix of ['locationType=farm&locationType=delivery', 'locationType[kind]=farm']) {
      const result = await request(app).get('/users?' + suffix).set('Authorization', authorization('alice'));
      expect(result.status).toBe(400);
    }
    expect(mockScans).toHaveLength(0);
  });

  test('a shared API key cannot list account collections', async () => {
    for (const path of ['/conversations', '/users']) {
      const result = await request(app).get(path).set('x-api-key', process.env.API_KEY);
      expect(result.status).toBe(401);
    }
    expect(mockScans).toHaveLength(0);
  });

  test('approved browser origins can read pagination headers without exposing private keys', async () => {
    const result = await request(app).get('/users?limit=1').set('Authorization', authorization('alice')).set('Origin', 'https://www.ntari.org');
    expect(result.status).toBe(200);
    expect(result.headers['access-control-expose-headers']).toContain('X-Next-Cursor');
    expect(result.headers['access-control-expose-headers']).toContain('X-Pagination');
    expect(result.headers['access-control-expose-headers']).toContain('Retry-After');
    expect(JSON.stringify(result.body)).not.toContain('private@example.invalid');
  });

  test.each(['0', '-1', '101', '1junk', '1.5', '', '1&limit=2'])('invalid limit %s fails before a scan', async limit => {
    const result = await request(app).get(`/conversations?limit=${limit}`).set('Authorization', authorization('alice'));
    expect(result.status).toBe(400);
    expect(mockScans).toHaveLength(0);
  });

  test('defaults are bounded and malformed cursors fail before scanning', async () => {
    const first = await request(app).get('/users').set('Authorization', authorization('alice'));
    expect(first.status).toBe(200);
    expect(mockScans[0].Limit).toBe(50);
    mockScans = [];
    for (const cursor of ['invalid', '%%%','']) {
      const result = await request(app).get('/users').query({ cursor }).set('Authorization', authorization('alice'));
      expect(result.status).toBe(400);
    }
    expect(mockScans).toHaveLength(0);
  });

  test('encrypted cursors bind account, collection, filters, and limit', async () => {
    const token = authorization('alice');
    mockTables.Users[0].id = 'private-account-continuation-key';
    const first = await request(app).get('/users?limit=1&locationType=farm').set('Authorization', token);
    const cursor = first.headers['x-next-cursor'];
    expect(typeof cursor).toBe('string');
    expect(Buffer.from(cursor, 'base64url').toString()).not.toContain('private-account-continuation-key');
    mockScans = [];
    for (const [path, auth] of [
      ['/users?limit=1&locationType=delivery', token],
      ['/users?limit=2&locationType=farm', token],
      ['/users?limit=1&locationType=farm', authorization('bob')],
      ['/conversations?limit=1', token],
    ]) {
      const result = await request(app).get(path).query({ cursor }).set('Authorization', auth);
      expect(result.status).toBe(400);
    }
    const changed = cursor.slice(0, 12) + (cursor[12] === 'A' ? 'B' : 'A') + cursor.slice(13);
    expect((await request(app).get('/users?limit=1&locationType=farm').query({ cursor: changed }).set('Authorization', token)).status).toBe(400);
    expect(mockScans).toHaveLength(0);
  });

  test('cursors expire and database failures never return a successful partial page', async () => {
    const token = authorization('alice');
    const first = await request(app).get('/users?limit=1').set('Authorization', token);
    const cursor = first.headers['x-next-cursor'];
    const clock = jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 3600001);
    try {
      const expired = await request(app).get('/users?limit=1').query({ cursor }).set('Authorization', token);
      expect(expired.status).toBe(400);
    } finally { clock.mockRestore(); }
    const db = require('../lib/dynamodbClient');
    const originalScan = db.scan;
    db.scan = () => ({ promise: async () => { throw new Error('database unavailable'); } });
    try {
      const result = await request(app).get('/users').set('Authorization', token);
      expect(result.status).toBe(500);
      expect(result.headers['x-next-cursor']).toBeUndefined();
    } finally { db.scan = originalScan; }
  });
});
