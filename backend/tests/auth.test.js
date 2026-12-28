const request = require('supertest');
const express = require('express');
const createApiRouter = require('../routes');
const path = require('path');
const jwt = require('jsonwebtoken');

const app = express();
app.use(express.json());
app.use('/api', createApiRouter({
  usersFile: path.join(__dirname, '../data/test-users.json'),
  booksFile: path.join(__dirname, '../data/test-books.json'),
  readJSON: (file) => require('fs').existsSync(file) ? JSON.parse(require('fs').readFileSync(file, 'utf-8')) : [],
  writeJSON: (file, data) => require('fs').writeFileSync(file, JSON.stringify(data, null, 2)),
  authenticateToken: (req, res, next) => next(),
  SECRET_KEY: 'test_secret',
}));

describe('Auth API', () => {
  const testUser = { username: 'testuser', password: 'testpass' };

  it('POST /api/register should fail with missing fields', async () => {
    const res = await request(app).post('/api/register').send({ username: '' });
    expect(res.statusCode).toBe(400);
  });

  describe('User types', () => {
    let users;
    let typedApp;

    beforeEach(() => {
      users = [
        { username: 'admin', password: 'pass', type: 'Administrator', favorites: [] },
        { username: 'legacy', password: 'pass', favorites: [] },
      ];
      typedApp = express();
      typedApp.use(express.json());
      typedApp.use('/api', createApiRouter({
        usersFile: 'users',
        readJSON: () => users,
        writeJSON: (file, data) => { users = data; },
        authenticateToken: (req, res, next) => {
          try {
            req.user = jwt.verify((req.headers.authorization || '').split(' ')[1], 'test_secret');
            next();
          } catch {
            res.sendStatus(401);
          }
        },
        SECRET_KEY: 'test_secret',
      }));
    });

    it('registers new users as members even if an administrator type is submitted', async () => {
      const credentials = { username: 'newuser', password: 'pass' };
      const registration = await request(typedApp).post('/api/register').send({ ...credentials, type: 'Administrator' });
      expect(registration.statusCode).toBe(201);
      expect(users.find(user => user.username === credentials.username).type).toBe('Member');
      const login = await request(typedApp).post('/api/login').send(credentials);
      expect(login.body.type).toBe('Member');
    });

    it('returns the assigned type at login and looks up the current type for existing sessions', async () => {
      const login = await request(typedApp).post('/api/login').send({ username: 'admin', password: 'pass' });
      expect(login.body.type).toBe('Administrator');
      const token = login.body.token;
      const current = await request(typedApp).get('/api/me').set('Authorization', 'Bearer ' + token);
      expect(current.body.type).toBe('Administrator');
      users[0].type = 'Member';
      const updated = await request(typedApp).get('/api/me').set('Authorization', 'Bearer ' + token);
      expect(updated.body.type).toBe('Member');
      expect((await request(typedApp).get('/api/me')).statusCode).toBe(401);
    });

    it('treats legacy users without a type as members', async () => {
      const login = await request(typedApp).post('/api/login').send({ username: 'legacy', password: 'pass' });
      expect(login.body.type).toBe('Member');
      const current = await request(typedApp).get('/api/me').set('Authorization', 'Bearer ' + login.body.token);
      expect(current.body.type).toBe('Member');
    });

    it('limits repeated current-user lookups', async () => {
      for (let i = 0; i < 120; i++) {
        expect((await request(typedApp).get('/api/me')).statusCode).toBe(401);
      }
      expect((await request(typedApp).get('/api/me')).statusCode).toBe(429);
    });
  });

  it('POST /api/register should succeed with valid data', async () => {
    const res = await request(app).post('/api/register').send(testUser);
    // 201 or 409 if already exists
    expect([201, 409]).toContain(res.statusCode);
  });

  it('POST /api/register should fail if user already exists', async () => {
    await request(app).post('/api/register').send(testUser); // ensure exists
    const res = await request(app).post('/api/register').send(testUser);
    expect(res.statusCode).toBe(409);
  });

  it('POST /api/login should succeed with correct credentials', async () => {
    await request(app).post('/api/register').send(testUser); // ensure exists
    const res = await request(app).post('/api/login').send(testUser);
    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('POST /api/login should fail with wrong password', async () => {
    const res = await request(app).post('/api/login').send({ username: testUser.username, password: 'wrong' });
    expect(res.statusCode).toBe(401);
  });

  it('POST /api/login should fail with missing fields', async () => {
    const res = await request(app).post('/api/login').send({ username: '' });
    expect(res.statusCode).toBe(401);
  });
});
