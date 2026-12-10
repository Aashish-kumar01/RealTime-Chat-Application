import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import http from 'http';
import User from '../models/User.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import { app } from '../server.js';

let mongoServer;
let testServer;
let baseUrl;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  testServer = http.createServer(app);
  await new Promise((resolve) => {
    testServer.listen(0, () => {
      const port = testServer.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
  if (testServer) await new Promise((resolve) => testServer.close(resolve));
});

test('Backend Health & Auth Flow', async (t) => {
  let user1Token;
  let user1Id;
  let user2Token;
  let user2Id;
  let conversationId;

  await t.test('1. Health check endpoint responds with 200 OK', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.status, 'ok');
  });

  await t.test('2. Register User A (Alice)', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice Johnson',
        username: 'alice',
        email: 'alice@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!'
      })
    });
    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.ok(json.data.token);
    user1Token = json.data.token;
    user1Id = json.data._id;
  });

  await t.test('3. Register User B (Bob)', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bob Smith',
        username: 'bob',
        email: 'bob@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!'
      })
    });
    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.ok(json.data.token);
    user2Token = json.data.token;
    user2Id = json.data._id;
  });

  await t.test('4. Duplicate registration fails gracefully', async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Duplicate Alice',
        username: 'alice',
        email: 'alice@example.com',
        password: 'Password123!'
      })
    });
    assert.equal(res.status, 400);
    const json = await res.json();
    assert.equal(json.success, false);
  });

  await t.test('5. Login with invalid password fails', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'alice',
        password: 'WrongPassword'
      })
    });
    assert.equal(res.status, 401);
    const json = await res.json();
    assert.equal(json.success, false);
  });

  await t.test('6. Login with valid credentials succeeds', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        identifier: 'alice',
        password: 'Password123!'
      })
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(json.data.username, 'alice');
  });

  await t.test('7. Protected route /api/auth/me returns current user', async () => {
    const res = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${user1Token}` }
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.data.username, 'alice');
  });

  await t.test('8. User A searches for User B', async () => {
    const res = await fetch(`${baseUrl}/api/users?search=bob`, {
      headers: { Authorization: `Bearer ${user1Token}` }
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.data.length, 1);
    assert.equal(json.data[0].username, 'bob');
  });

  await t.test('9. User A starts conversation with User B', async () => {
    const res = await fetch(`${baseUrl}/api/conversations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user1Token}`
      },
      body: JSON.stringify({ userId: user2Id })
    });
    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.success, true);
    conversationId = json.data._id;
  });

  await t.test('10. User A sends message to User B', async () => {
    const res = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user1Token}`
      },
      body: JSON.stringify({
        conversationId,
        content: 'Hello Bob! This is real-time chat with WebSockets.'
      })
    });
    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(json.data.content, 'Hello Bob! This is real-time chat with WebSockets.');
  });

  await t.test('11. User B fetches messages and verifies received message', async () => {
    const res = await fetch(`${baseUrl}/api/messages/${conversationId}`, {
      headers: { Authorization: `Bearer ${user2Token}` }
    });
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(json.data.length, 1);
    assert.equal(json.data[0].content, 'Hello Bob! This is real-time chat with WebSockets.');
  });

  await t.test('12. User B replies to User A', async () => {
    const res = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user2Token}`
      },
      body: JSON.stringify({
        conversationId,
        content: 'Hey Alice! I received your message instantly.'
      })
    });
    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.data.content, 'Hey Alice! I received your message instantly.');
  });

  await t.test('13. Create Group Chat with Alice and Bob', async () => {
    const res = await fetch(`${baseUrl}/api/groups`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${user1Token}`
      },
      body: JSON.stringify({
        name: 'Developers Channel',
        users: [user2Id]
      })
    });
    assert.equal(res.status, 201);
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(json.data.groupName, 'Developers Channel');
    assert.equal(json.data.isGroup, true);
  });
});
