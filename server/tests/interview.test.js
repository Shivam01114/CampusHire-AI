import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, beforeEach, describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import InterviewSession from '../src/models/InterviewSession.js';
import JobRole from '../src/models/JobRole.js';
import User from '../src/models/User.js';

process.env.JWT_SECRET = 'test_jwt_secret_for_campushire_interview_suite_123456';
process.env.USE_MOCK_AI = 'true';

const VALID_JOB_ID = '507f1f77bcf86cd799439031';
const MISSING_JOB_ID = '507f1f77bcf86cd799439032';
const OWNER_USER_ID = '507f1f77bcf86cd799439033';
const OTHER_USER_ID = '507f1f77bcf86cd799439034';

const sessionsStore = [];
const origUserFindById = User.findById;
const origJobFindOne = JobRole.findOne;
const origSessionCreate = InterviewSession.create;
const origSessionFindById = InterviewSession.findById;
const origSessionFind = InterviewSession.find;

const MOCK_JOB = {
  _id: VALID_JOB_ID,
  title: 'Backend Engineer',
  company: 'CloudScale',
  description: 'Design scalable Node.js and MongoDB services.',
  requiredSkills: ['Node.js', 'Express', 'MongoDB', 'Redis'],
  isActive: true,
};

function makeSessionDoc(raw) {
  return {
    ...raw,
    turns: raw.turns.map((t) => ({ ...t })),
    async save() {
      const idx = sessionsStore.findIndex((s) => String(s._id) === String(this._id));
      if (idx >= 0) {
        sessionsStore[idx] = {
          ...this,
          turns: this.turns.map((t) => ({ ...t })),
        };
      }
      return this;
    },
  };
}

describe('CampusHire AI Day 5 Multi-Turn Mock Interview Suite', () => {
  let server;
  let baseUrl;
  let ownerToken;
  let otherToken;

  before(async () => {
    User.findById = (id) => ({
      select() {
        return this;
      },
      lean() {
        const strId = String(id);
        if (strId === OWNER_USER_ID || strId === OTHER_USER_ID) {
          return Promise.resolve({
            _id: strId,
            name: strId === OWNER_USER_ID ? 'Owner Student' : 'Other Student',
            email: `${strId}@campus.edu`,
            role: 'student',
          });
        }
        return Promise.resolve(null);
      },
    });

    JobRole.findOne = (filter) => ({
      lean() {
        if (String(filter?._id) === VALID_JOB_ID && filter?.isActive === true) {
          return Promise.resolve(MOCK_JOB);
        }
        return Promise.resolve(null);
      },
    });

    InterviewSession.create = async (doc) => {
      const created = {
        _id: `507f1f77bcf86cd7994391${String(sessionsStore.length + 10)}`,
        createdAt: new Date().toISOString(),
        ...doc,
      };
      sessionsStore.push(created);
      return created;
    };

    InterviewSession.findById = (id) => {
      const query = {
        _lean: false,
        populate() {
          return this;
        },
        lean() {
          this._lean = true;
          return this.exec();
        },
        exec() {
          const found = sessionsStore.find((s) => String(s._id) === String(id));
          if (!found) return Promise.resolve(null);
          const withJob = {
            ...found,
            jobRoleId: MOCK_JOB,
          };
          return Promise.resolve(this._lean ? withJob : makeSessionDoc(withJob));
        },
        then(resolve, reject) {
          return this.exec().then(resolve, reject);
        },
      };
      return query;
    };

    InterviewSession.find = (filter) => ({
      sort() {
        return this;
      },
      populate() {
        return this;
      },
      lean() {
        const items = sessionsStore
          .filter((s) => String(s.userId) === String(filter.userId))
          .reverse()
          .map((s) => ({
            ...s,
            jobRoleId: {
              _id: MOCK_JOB._id,
              title: MOCK_JOB.title,
              company: MOCK_JOB.company,
            },
          }));
        return Promise.resolve(items);
      },
    });

    ownerToken = jwt.sign(
      { sub: OWNER_USER_ID, role: 'student' },
      process.env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn: '1h' }
    );
    otherToken = jwt.sign(
      { sub: OTHER_USER_ID, role: 'student' },
      process.env.JWT_SECRET,
      { algorithm: 'HS256', expiresIn: '1h' }
    );

    const app = createApp();
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    User.findById = origUserFindById;
    JobRole.findOne = origJobFindOne;
    InterviewSession.create = origSessionCreate;
    InterviewSession.findById = origSessionFindById;
    InterviewSession.find = origSessionFind;
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    sessionsStore.length = 0;
  });

  it('requires authentication on all interview endpoints', async () => {
    const res = await fetch(`${baseUrl}/api/interviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobRoleId: VALID_JOB_ID }),
    });
    assert.equal(res.status, 401);

    const myRes = await fetch(`${baseUrl}/api/interviews/my`);
    assert.equal(myRes.status, 401);
  });

  it('returns 404 when starting an interview for a missing JobRole', async () => {
    const res = await fetch(`${baseUrl}/api/interviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `token=${ownerToken}`,
      },
      body: JSON.stringify({ jobRoleId: MISSING_JOB_ID }),
    });
    assert.equal(res.status, 404);
  });

  it('enforces ownership (403) and runs a complete 5-turn interview to completion', async () => {
    // Start interview
    const startRes = await fetch(`${baseUrl}/api/interviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `token=${ownerToken}`,
      },
      body: JSON.stringify({ jobRoleId: VALID_JOB_ID }),
    });
    assert.equal(startRes.status, 201);
    const startBody = await startRes.json();
    const sessionId = startBody.data._id;
    assert.equal(startBody.data.status, 'in_progress');
    assert.equal(startBody.data.turns.length, 1);

    // Ownership check by another user
    const otherGet = await fetch(`${baseUrl}/api/interviews/${sessionId}`, {
      headers: { Cookie: `token=${otherToken}` },
    });
    assert.equal(otherGet.status, 403);

    const otherAnswer = await fetch(`${baseUrl}/api/interviews/${sessionId}/answer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `token=${otherToken}`,
      },
      body: JSON.stringify({ answer: 'Attempting to answer another student session.' }),
    });
    assert.equal(otherAnswer.status, 403);

    // Short answer validation check
    const shortRes = await fetch(`${baseUrl}/api/interviews/${sessionId}/answer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `token=${ownerToken}`,
      },
      body: JSON.stringify({ answer: 'hi' }),
    });
    assert.equal(shortRes.status, 400);

    // Submit 5 answers
    const askedQuestions = new Set([startBody.data.turns[0].question]);
    let latestSession = startBody.data;

    for (let turn = 1; turn <= 5; turn += 1) {
      const answerRes = await fetch(`${baseUrl}/api/interviews/${sessionId}/answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `token=${ownerToken}`,
        },
        body: JSON.stringify({
          answer: `Turn ${turn}: Using Node.js, Express, and MongoDB we handled caching, validation, and latency trade-offs with measurable test coverage.`,
        }),
      });
      assert.equal(answerRes.status, 200);
      const body = await answerRes.json();
      latestSession = body.data;

      if (turn < 5) {
        assert.equal(latestSession.status, 'in_progress');
        assert.equal(latestSession.turns.length, turn + 1);
        const nextQ = latestSession.turns[turn].question;
        assert.ok(!askedQuestions.has(nextQ), 'Interview questions must not repeat');
        askedQuestions.add(nextQ);
      } else {
        assert.equal(latestSession.status, 'completed');
        assert.equal(latestSession.turns.length, 5);
        assert.equal(typeof latestSession.overallScore, 'number');
        assert.ok(latestSession.overallScore >= 0 && latestSession.overallScore <= 100);
      }
    }

    // 6th answer after completion is rejected
    const extraRes = await fetch(`${baseUrl}/api/interviews/${sessionId}/answer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `token=${ownerToken}`,
      },
      body: JSON.stringify({ answer: 'Extra answer after completion.' }),
    });
    assert.equal(extraRes.status, 400);

    // History endpoint returns the completed session
    const myRes = await fetch(`${baseUrl}/api/interviews/my`, {
      headers: { Cookie: `token=${ownerToken}` },
    });
    assert.equal(myRes.status, 200);
    const myBody = await myRes.json();
    assert.equal(myBody.data.length, 1);
    assert.equal(myBody.data[0].status, 'completed');
  });

  it('scores wrong or irrelevant answers 0/10 and 0/100 overall', async () => {
    const startRes = await fetch(`${baseUrl}/api/interviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `token=${ownerToken}`,
      },
      body: JSON.stringify({ jobRoleId: VALID_JOB_ID }),
    });
    const startBody = await startRes.json();
    const sessionId = startBody.data._id;

    const wrongAnswers = [
      'I do not know',
      'bananas apples oranges purple elephant',
      'wrong answer here',
      'completely unrelated sentence about weather today',
      'idk sorry',
    ];

    let finalSession;
    for (const ans of wrongAnswers) {
      const res = await fetch(`${baseUrl}/api/interviews/${sessionId}/answer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `token=${ownerToken}`,
        },
        body: JSON.stringify({ answer: ans }),
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      finalSession = body.data;
    }

    assert.equal(finalSession.status, 'completed');
    assert.equal(finalSession.overallScore, 0);
    for (const turn of finalSession.turns) {
      assert.equal(turn.score, 0);
    }
  });
});
