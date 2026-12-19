import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, beforeEach, describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { createGoogleAuthCallback } from '../src/controllers/auth.controller.js';
import JobRole from '../src/models/JobRole.js';
import User from '../src/models/User.js';

process.env.JWT_SECRET = 'test_jwt_secret_for_campushire_integration_suite_123456';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.GOOGLE_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';
process.env.GOOGLE_CLIENT_SECRET = 'test-google-client-secret';

const usersStore = [];
const jobsStore = [];

// Save original Mongoose methods so we can restore after tests
const origUserFindOne = User.findOne;
const origUserFindById = User.findById;
const origUserCreate = User.create;
const origJobCreate = JobRole.create;

function makeQuery(result) {
  return {
    select() {
      return this;
    },
    lean() {
      return Promise.resolve(result ? { ...result } : null);
    },
    then(resolve, reject) {
      return Promise.resolve(result).then(resolve, reject);
    },
  };
}

function attachUserSave(doc) {
  return {
    ...doc,
    async save() {
      const idx = usersStore.findIndex((u) => u._id === this._id);
      if (idx >= 0) {
        usersStore[idx] = { ...this };
      }
      return this;
    },
  };
}

function extractCookies(response) {
  const setCookie = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
  const jar = {};
  for (const header of setCookie) {
    const [pair] = header.split(';');
    const eqIndex = pair.indexOf('=');
    if (eqIndex > 0) {
      jar[pair.slice(0, eqIndex).trim()] = pair.slice(eqIndex + 1).trim();
    }
  }
  return { rawHeaders: setCookie, jar };
}

describe('CampusHire AI Authentication, RBAC & Google OAuth Suite', () => {
  let server;
  let baseUrl;

  before(async () => {
    User.findOne = (query) => {
      let found = null;
      if (query?.$or) {
        found = usersStore.find((u) =>
          query.$or.some(
            (cond) =>
              (cond.googleId && u.googleId === cond.googleId) ||
              (cond.email && u.email === cond.email)
          )
        );
      } else if (query?.email) {
        found = usersStore.find((u) => u.email === query.email);
      }
      return makeQuery(found ? attachUserSave(found) : null);
    };

    User.findById = (id) => {
      const found = usersStore.find((u) => u._id === String(id));
      if (!found) return makeQuery(null);
      const { passwordHash: _ph, ...withoutHash } = found;
      return makeQuery(withoutHash);
    };

    User.create = async (doc) => {
      const created = attachUserSave({
        _id: `user_${usersStore.length + 1}`,
        role: 'student',
        authProvider: 'local',
        emailVerified: false,
        avatar: '',
        createdAt: new Date().toISOString(),
        ...doc,
      });
      usersStore.push(created);
      return created;
    };

    JobRole.create = async (doc) => {
      const created = {
        _id: `job_${jobsStore.length + 1}`,
        isActive: true,
        createdAt: new Date().toISOString(),
        ...doc,
      };
      jobsStore.push(created);
      return created;
    };

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    User.findOne = origUserFindOne;
    User.findById = origUserFindById;
    User.create = origUserCreate;
    JobRole.create = origJobCreate;
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    usersStore.length = 0;
    jobsStore.length = 0;
  });

  it('registers a student, hashes password, enforces student role, and sets HttpOnly cookie', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Priya Nair',
        email: 'priya@campus.edu',
        password: 'StrongPassword123',
        role: 'admin', // attempt privilege escalation
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.user.role, 'student');
    assert.equal(body.user.passwordHash, undefined);

    const { rawHeaders, jar } = extractCookies(res);
    assert.ok(jar.token, 'Expected HttpOnly token cookie');
    assert.ok(
      rawHeaders.some((h) => h.includes('HttpOnly') && h.includes('SameSite=Lax')),
      'Cookie must include HttpOnly and SameSite=Lax'
    );
    assert.notEqual(usersStore[0].passwordHash, 'StrongPassword123');
  });

  it('rejects wrong password with 401 and does not issue cookie', async () => {
    await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Priya Nair',
        email: 'priya@campus.edu',
        password: 'StrongPassword123',
      }),
    });

    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'priya@campus.edu',
        password: 'WrongPassword!',
      }),
    });

    assert.equal(badLogin.status, 401);
    const { jar } = extractCookies(badLogin);
    assert.equal(jar.token, undefined);
  });

  it('blocks $ operator injection in request payloads', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: { $ne: '' },
        password: 'password123',
      }),
    });

    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
  });

  it('rejects missing cookie, Authorization-header bypass, tampered JWT, and expired JWT', async () => {
    const reg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rohan Das',
        email: 'rohan@campus.edu',
        password: 'Password123',
      }),
    });
    const { jar } = extractCookies(reg);

    // 1. Missing cookie
    const noCookie = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(noCookie.status, 401);

    // 2. Authorization header without cookie (must be rejected)
    const headerOnly = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${jar.token}` },
    });
    assert.equal(headerOnly.status, 401);

    // 3. Tampered JWT signature
    const parts = jar.token.split('.');
    const tampered = `${parts[0]}.${parts[1]}.tamperedSignature123`;
    const tamperedRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: `token=${tampered}` },
    });
    assert.equal(tamperedRes.status, 401);

    // 4. Expired JWT
    const expiredToken = jwt.sign(
      { sub: usersStore[0]._id, role: 'student' },
      process.env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn: -10 }
    );
    const expiredRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: `token=${expiredToken}` },
    });
    assert.equal(expiredRes.status, 401);
    const expiredBody = await expiredRes.json();
    assert.match(expiredBody.message, /expired/i);

    // 5. Valid cookie succeeds
    const validRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: `token=${jar.token}` },
    });
    assert.equal(validRes.status, 200);
  });

  it('enforces RBAC: denies Student (403) and allows Admin (201) on POST /api/jobs', async () => {
    const stuReg = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Student User',
        email: 'student@campus.edu',
        password: 'Password123',
      }),
    });
    const stuCookie = extractCookies(stuReg).jar.token;

    const jobPayload = {
      title: 'SDE Intern',
      company: 'CloudScale',
      description: 'Build reliable backend APIs and services.',
      requiredSkills: ['Node.js', 'Express'],
    };

    const forbiddenRes = await fetch(`${baseUrl}/api/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `token=${stuCookie}`,
      },
      body: JSON.stringify(jobPayload),
    });
    assert.equal(forbiddenRes.status, 403);

    // Create an Admin user directly in store and issue valid Admin JWT
    const adminUser = await User.create({
      name: 'Admin Coordinator',
      email: 'admin@campus.edu',
      passwordHash: 'hashed',
      role: 'admin',
    });
    const adminToken = jwt.sign(
      { sub: adminUser._id, role: 'admin' },
      process.env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn: '1h' }
    );

    const allowedRes = await fetch(`${baseUrl}/api/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `token=${adminToken}`,
      },
      body: JSON.stringify(jobPayload),
    });
    assert.equal(allowedRes.status, 201);
  });

  it('clears token cookie on logout', async () => {
    const res = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' });
    assert.equal(res.status, 200);
    const { rawHeaders } = extractCookies(res);
    assert.ok(
      rawHeaders.some((h) => h.startsWith('token=;') && h.includes('Expires=')),
      'Logout must clear the token cookie'
    );
  });

  it('handles Google OAuth redirect, CSRF state mismatch, unverified email, and verified login', async () => {
    // 1. OAuth redirect sets oauth_state cookie
    const redirectRes = await fetch(`${baseUrl}/api/auth/google`, { redirect: 'manual' });
    assert.equal(redirectRes.status, 302);
    const location = redirectRes.headers.get('location');
    assert.ok(location.startsWith('https://accounts.google.com/o/oauth2/v2/auth'));
    const { jar } = extractCookies(redirectRes);
    assert.ok(jar.oauth_state);

    // 2. CSRF state mismatch redirects with error
    const mismatchRes = await fetch(
      `${baseUrl}/api/auth/google/callback?code=abc&state=wrong_state`,
      {
        redirect: 'manual',
        headers: { Cookie: `oauth_state=${jar.oauth_state}` },
      }
    );
    assert.equal(mismatchRes.status, 302);
    assert.match(mismatchRes.headers.get('location'), /error=oauth_state_mismatch/);

    // 3. Test unverified Google email rejection via createGoogleAuthCallback
    const unverifiedHandler = createGoogleAuthCallback(() => ({
      async getToken() {
        return { tokens: { id_token: 'mock_id_token' } };
      },
      async verifyIdToken() {
        return {
          getPayload: () => ({
            sub: 'google_sub_1',
            email: 'unverified@gmail.com',
            email_verified: false,
          }),
        };
      },
    }));

    const mockResUnverified = {
      redirectedTo: null,
      clearCookie() {},
      cookie() {},
      redirect(url) {
        this.redirectedTo = url;
      },
    };
    await unverifiedHandler(
      { query: { code: 'valid_code', state: 's1' }, cookies: { oauth_state: 's1' } },
      mockResUnverified
    );
    assert.match(mockResUnverified.redirectedTo, /error=email_not_verified/);
    assert.equal(usersStore.length, 0);

    // 4. Test verified Google OAuth login & user creation
    const verifiedHandler = createGoogleAuthCallback(() => ({
      async getToken() {
        return { tokens: { id_token: 'mock_id_token' } };
      },
      async verifyIdToken() {
        return {
          getPayload: () => ({
            sub: 'google_sub_2',
            email: 'ananya@gmail.com',
            email_verified: true,
            name: 'Ananya Verma',
            picture: 'https://example.com/avatar.png',
          }),
        };
      },
    }));

    const issuedCookies = {};
    const mockResVerified = {
      redirectedTo: null,
      clearCookie() {},
      cookie(name, val, opts) {
        issuedCookies[name] = { val, opts };
      },
      redirect(url) {
        this.redirectedTo = url;
      },
    };
    await verifiedHandler(
      { query: { code: 'valid_code', state: 's1' }, cookies: { oauth_state: 's1' } },
      mockResVerified
    );
    assert.equal(mockResVerified.redirectedTo, 'http://localhost:5173/student');
    assert.ok(issuedCookies.token.val);
    assert.equal(issuedCookies.token.opts.httpOnly, true);
    assert.equal(usersStore.length, 1);
    assert.equal(usersStore[0].authProvider, 'google');
    assert.equal(usersStore[0].emailVerified, true);
    assert.equal(usersStore[0].role, 'student');
  });
});
