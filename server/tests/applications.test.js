const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const Application = require('../src/models/Application');

let mongod;

// Uses MONGO_URI_TEST (a throwaway database) when provided; otherwise spins up
// an in-memory MongoDB, which downloads a mongod binary on first run.
beforeAll(async () => {
  let uri = process.env.MONGO_URI_TEST;
  if (!uri) {
    mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
  }
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

afterEach(async () => {
  await Application.deleteMany({});
});

const valid = { company: 'Acme', role: 'ML Intern', status: 'Applied' };

describe('POST /api/applications', () => {
  it('creates an application and persists it', async () => {
    const res = await request(app).post('/api/applications').send(valid);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject(valid);
    expect(await Application.countDocuments()).toBe(1);
  });

  it('defaults status to Applied', async () => {
    const res = await request(app).post('/api/applications').send({ company: 'A', role: 'B' });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('Applied');
  });

  it('rejects missing required fields with details', async () => {
    const res = await request(app).post('/api/applications').send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
    expect(res.body.details).toEqual(
      expect.arrayContaining(['Company is required', 'Role is required'])
    );
  });

  it('rejects an invalid status', async () => {
    const res = await request(app).post('/api/applications').send({ ...valid, status: 'Ghosted' });
    expect(res.status).toBe(400);
  });

  it('rejects a bad job URL', async () => {
    const res = await request(app).post('/api/applications').send({ ...valid, jobUrl: 'not-a-url' });
    expect(res.status).toBe(400);
  });

  it('rejects whitespace-only company with validation details', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send({ ...valid, company: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
    expect(res.body.details).toEqual(expect.arrayContaining(['Company is required']));
  });

  it('rejects notes longer than 1000 characters with validation details', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send({ ...valid, notes: 'a'.repeat(1001) });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
    expect(res.body.details).toEqual(
      expect.arrayContaining(['Notes must be at most 1000 characters'])
    );
  });

  it('ignores non-writable fields (mass assignment)', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send({ ...valid, _id: '507f1f77bcf86cd799439011', createdAt: '2000-01-01' });
    expect(res.status).toBe(201);
    expect(res.body._id).not.toBe('507f1f77bcf86cd799439011');
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Content-Type', 'application/json')
      .send('{"company": ');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Malformed JSON body');
  });
});

describe('GET /api/applications', () => {
  beforeEach(async () => {
    await Application.create([
      { company: 'Acme', role: 'ML Intern', status: 'Applied' },
      { company: 'Globex', role: 'Backend Dev', status: 'Interview' },
      { company: 'Initech', role: 'Data Analyst', status: 'Rejected' },
    ]);
  });

  it('lists all applications', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
  });

  it('filters by status', async () => {
    const res = await request(app).get('/api/applications?status=Interview');
    expect(res.body).toHaveLength(1);
    expect(res.body[0].company).toBe('Globex');
  });

  it('searches company and role case-insensitively', async () => {
    const res = await request(app).get('/api/applications?search=intern');
    expect(res.body).toHaveLength(1);
    expect(res.body[0].company).toBe('Acme');
  });

  it('treats regex characters in search literally', async () => {
    const res = await request(app).get('/api/applications?search=.*');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(0);
  });

  it('treats an empty search string as no filter', async () => {
    const res = await request(app).get('/api/applications?search=');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
  });

  it('rejects a search longer than 100 characters', async () => {
    const res = await request(app).get('/api/applications?search=' + 'a'.repeat(101));
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Search must be at most 100 characters');
  });

  it('rejects an unknown status filter', async () => {
    const res = await request(app).get('/api/applications?status=Nope');
    expect(res.status).toBe(400);
  });
});

describe('GET/PUT/DELETE /api/applications/:id', () => {
  it('gets one application', async () => {
    const doc = await Application.create(valid);
    const res = await request(app).get(`/api/applications/${doc._id}`);
    expect(res.status).toBe(200);
    expect(res.body.company).toBe('Acme');
  });

  it('returns 404 for a well-formed but unknown id', async () => {
    const res = await request(app).get('/api/applications/507f1f77bcf86cd799439011');
    expect(res.status).toBe(404);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/applications/123');
    expect(res.status).toBe(400);
  });

  it('updates status and validates on update', async () => {
    const doc = await Application.create(valid);
    const ok = await request(app).put(`/api/applications/${doc._id}`).send({ status: 'Offer' });
    expect(ok.status).toBe(200);
    expect(ok.body.status).toBe('Offer');

    const bad = await request(app).put(`/api/applications/${doc._id}`).send({ status: 'Ghosted' });
    expect(bad.status).toBe(400);
    expect((await Application.findById(doc._id)).status).toBe('Offer');
  });

  it('updates with an empty body and returns unchanged', async () => {
    const doc = await Application.create(valid);
    const res = await request(app).put(`/api/applications/${doc._id}`).send({});
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('Applied');
    expect(res.body.company).toBe(doc.company);
    expect(res.body.role).toBe(doc.role);
  });

  it('deletes an application', async () => {
    const doc = await Application.create(valid);
    const res = await request(app).delete(`/api/applications/${doc._id}`);
    expect(res.status).toBe(204);
    expect(await Application.countDocuments()).toBe(0);
  });

  it('returns 404 when deleting something that does not exist', async () => {
    const res = await request(app).delete('/api/applications/507f1f77bcf86cd799439011');
    expect(res.status).toBe(404);
  });
});

describe('GET /api/applications/stats', () => {
  it('returns zero-filled counts when empty', async () => {
    const res = await request(app).get('/api/applications/stats');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
    expect(res.body.byStatus).toEqual({ Wishlist: 0, Applied: 0, Interview: 0, Offer: 0, Rejected: 0 });
  });

  it('counts by status', async () => {
    await Application.create([
      { company: 'A', role: 'x', status: 'Applied' },
      { company: 'B', role: 'x', status: 'Applied' },
      { company: 'C', role: 'x', status: 'Offer' },
    ]);
    const res = await request(app).get('/api/applications/stats');
    expect(res.body.total).toBe(3);
    expect(res.body.byStatus.Applied).toBe(2);
    expect(res.body.byStatus.Offer).toBe(1);
  });
});

describe('misc', () => {
  it('health check works', async () => {
    const res = await request(app).get('/api/health');
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('unknown routes return JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/Route not found/);
  });
});
