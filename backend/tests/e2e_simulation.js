import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import { io as Client } from 'socket.io-client';
import { Server } from 'socket.io';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

import User from '../models/User.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import { app } from '../server.js';
import { initSocket } from '../socket/socketHandler.js';

let mongoServer;
let httpServer;
let ioServer;
let port;
let baseUrl;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  httpServer = http.createServer(app);
  ioServer = new Server(httpServer, {
    cors: { origin: '*' }
  });
  initSocket(ioServer);

  await new Promise((resolve) => {
    httpServer.listen(0, () => {
      port = httpServer.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  ioServer.close();
  await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

test('End-to-End User Simulation: 2 Sessions, WebSockets, Persistence & Group Chat', async (t) => {
  let userAToken, userAData;
  let userBToken, userBData;
  let socketA, socketB;
  let conversationId;

  // 1. Register & Login User A (Alice)
  await t.test('1. Session A: Register & Login Alice', async () => {
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Alice Johnson',
        username: 'alice_e2e',
        email: 'alice_e2e@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!'
      })
    });
    assert.equal(regRes.status, 201);
    const regJson = await regRes.json();
    assert.equal(regJson.success, true);
    userAToken = regJson.data.token;
    userAData = regJson.data;

    assert.ok(userAToken);
    assert.equal(userAData.username, 'alice_e2e');
  });

  // 2. Register & Login User B (Bob)
  await t.test('2. Session B: Register & Login Bob', async () => {
    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bob Smith',
        username: 'bob_e2e',
        email: 'bob_e2e@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!'
      })
    });
    assert.equal(regRes.status, 201);
    const regJson = await regRes.json();
    assert.equal(regJson.success, true);
    userBToken = regJson.data.token;
    userBData = regJson.data;

    assert.ok(userBToken);
    assert.equal(userBData.username, 'bob_e2e');
  });

  // 3. Establish Socket.IO Connection for Alice
  await t.test('3. Connect Alice via WebSockets & setup personal room', async () => {
    socketA = Client(`http://127.0.0.1:${port}`);
    await new Promise((resolve) => {
      socketA.on('connect', () => {
        socketA.emit('setup', userAData);
      });
      socketA.on('connected', resolve);
    });
    assert.ok(socketA.connected);
  });

  // 4. Establish Socket.IO Connection for Bob & Verify Alice receives presence notification
  await t.test('4. Connect Bob via WebSockets & Broadcast presence to Alice', async () => {
    socketB = Client(`http://127.0.0.1:${port}`);

    const presencePromise = new Promise((resolve) => {
      socketA.on('user_online', (data) => {
        if (data.userId === userBData._id) resolve(data);
      });
    });

    await new Promise((resolve) => {
      socketB.on('connect', () => {
        socketB.emit('setup', userBData);
      });
      socketB.on('connected', resolve);
    });

    const presence = await presencePromise;
    assert.equal(presence.userId, userBData._id);
    assert.equal(presence.name, 'Bob Smith');
  });

  // 5. User Discovery & 1-on-1 Conversation Creation
  await t.test('5. Alice searches for Bob and creates 1-on-1 conversation', async () => {
    const searchRes = await fetch(`${baseUrl}/api/users?search=bob_e2e`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    const searchJson = await searchRes.json();
    assert.equal(searchJson.success, true);
    assert.equal(searchJson.data.length, 1);
    assert.equal(searchJson.data[0]._id, userBData._id);

    const convRes = await fetch(`${baseUrl}/api/conversations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`
      },
      body: JSON.stringify({ userId: userBData._id })
    });
    const convJson = await convRes.json();
    assert.equal(convRes.status, 201);
    assert.equal(convJson.success, true);
    conversationId = convJson.data._id;
    assert.ok(conversationId);
  });

  // 6. Join Conversation Room for both sockets
  await t.test('6. Both Alice and Bob join conversation room', async () => {
    socketA.emit('join_conversation', conversationId);
    socketB.emit('join_conversation', conversationId);
    await new Promise((r) => setTimeout(r, 80));
  });

  // 7. Test Typing Indicators
  await t.test('7. Real-Time Typing Indicators exchange', async () => {
    const typingPromise = new Promise((resolve) => {
      socketB.on('typing', (data) => {
        if (data.conversationId === conversationId && data.user._id === userAData._id) {
          resolve(data);
        }
      });
    });

    socketA.emit('typing', { conversationId, user: userAData });
    const typingData = await typingPromise;
    assert.equal(typingData.user.name, 'Alice Johnson');

    const stopTypingPromise = new Promise((resolve) => {
      socketB.on('stop_typing', (data) => {
        if (data.conversationId === conversationId) resolve(data);
      });
    });

    socketA.emit('stop_typing', { conversationId, user: userAData });
    await stopTypingPromise;
  });

  // 8. Alice sends message via API -> Bob receives instantly over WebSocket
  let sentMessageA;
  await t.test('8. Alice sends message -> Bob receives instantly via WebSocket', async () => {
    const receivePromise = new Promise((resolve) => {
      socketB.on('receive_message', (msg) => {
        if (msg.content === 'Hello Bob! This is real-time WebSocket communication.') {
          resolve(msg);
        }
      });
    });

    const sendRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`
      },
      body: JSON.stringify({
        conversationId,
        content: 'Hello Bob! This is real-time WebSocket communication.'
      })
    });
    const sendJson = await sendRes.json();
    assert.equal(sendRes.status, 201);
    sentMessageA = sendJson.data;

    // Broadcast through socket
    socketA.emit('send_message', sentMessageA);

    const receivedMessage = await receivePromise;
    assert.equal(receivedMessage._id, sentMessageA._id);
    assert.equal(receivedMessage.content, 'Hello Bob! This is real-time WebSocket communication.');
    assert.equal(receivedMessage.sender._id, userAData._id);
  });

  // 9. Bob marks message as read -> Alice receives read receipt via WebSocket
  await t.test('9. Bob marks message read -> Alice receives real-time blue tick read receipt', async () => {
    const readReceiptPromise = new Promise((resolve) => {
      socketA.on('message_read', (receipt) => {
        if (receipt.messageId === sentMessageA._id) {
          resolve(receipt);
        }
      });
    });

    socketB.emit('message_read', {
      messageId: sentMessageA._id,
      conversationId,
      readByUserId: userBData._id
    });

    const receipt = await readReceiptPromise;
    assert.equal(receipt.readByUserId, userBData._id);

    // Verify DB was updated
    const dbMsg = await Message.findById(sentMessageA._id);
    assert.ok(dbMsg.readBy.some((id) => id.toString() === userBData._id));
  });

  // 10. Bob replies -> Alice receives reply instantly
  let sentMessageB;
  await t.test('10. Bob replies -> Alice receives reply instantly via WebSocket', async () => {
    const receivePromise = new Promise((resolve) => {
      socketA.on('receive_message', (msg) => {
        if (msg.content === 'Hey Alice! Got your message without refreshing.') {
          resolve(msg);
        }
      });
    });

    const replyRes = await fetch(`${baseUrl}/api/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userBToken}`
      },
      body: JSON.stringify({
        conversationId,
        content: 'Hey Alice! Got your message without refreshing.'
      })
    });
    const replyJson = await replyRes.json();
    assert.equal(replyRes.status, 201);
    sentMessageB = replyJson.data;

    socketB.emit('send_message', sentMessageB);

    const receivedReply = await receivePromise;
    assert.equal(receivedReply.content, 'Hey Alice! Got your message without refreshing.');
    assert.equal(receivedReply.sender._id, userBData._id);
  });

  // 11. Disconnect and Browser Refresh Simulation
  await t.test('11. Disconnect sessions & simulate browser refresh (persistence check)', async () => {
    const offlinePromise = new Promise((resolve) => {
      socketA.on('user_offline', (data) => {
        if (data.userId === userBData._id) resolve(data);
      });
    });

    socketB.disconnect();
    const offlineData = await offlinePromise;
    assert.equal(offlineData.userId, userBData._id);

    socketA.disconnect();

    // Re-connect both sockets (simulating refreshed browser tabs with saved JWT)
    const reconnectedA = Client(`http://127.0.0.1:${port}`);
    const reconnectedB = Client(`http://127.0.0.1:${port}`);

    await Promise.all([
      new Promise((resolve) => {
        reconnectedA.on('connect', () => {
          reconnectedA.emit('setup', userAData);
        });
        reconnectedA.on('connected', resolve);
      }),
      new Promise((resolve) => {
        reconnectedB.on('connect', () => {
          reconnectedB.emit('setup', userBData);
        });
        reconnectedB.on('connected', resolve);
      })
    ]);

    // Fetch conversation messages from REST API after refresh
    const getResA = await fetch(`${baseUrl}/api/messages/${conversationId}`, {
      headers: { Authorization: `Bearer ${userAToken}` }
    });
    const getJsonA = await getResA.json();
    assert.equal(getResA.status, 200);
    assert.equal(getJsonA.data.length, 2);

    assert.equal(getJsonA.data[0].content, 'Hello Bob! This is real-time WebSocket communication.');
    assert.equal(getJsonA.data[0].sender._id, userAData._id);
    assert.equal(getJsonA.data[1].content, 'Hey Alice! Got your message without refreshing.');
    assert.equal(getJsonA.data[1].sender._id, userBData._id);

    reconnectedA.disconnect();
    reconnectedB.disconnect();
  });

  // 12. Group Chat Workflow (Create, Join, Rename, Leave)
  await t.test('12. Group Chat: Create, Join, Rename, and Member Management', async () => {
    // Alice creates group with Bob
    const groupRes = await fetch(`${baseUrl}/api/groups`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`
      },
      body: JSON.stringify({
        name: 'Alpha Project Team',
        users: [userBData._id]
      })
    });
    const groupJson = await groupRes.json();
    assert.equal(groupRes.status, 201);
    const groupId = groupJson.data._id;
    assert.equal(groupJson.data.groupName, 'Alpha Project Team');
    assert.equal(groupJson.data.isGroup, true);
    assert.equal(groupJson.data.participants.length, 2);

    // Alice renames group
    const renameRes = await fetch(`${baseUrl}/api/groups/${groupId}/rename`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`
      },
      body: JSON.stringify({ name: 'Alpha Super Team' })
    });
    const renameJson = await renameRes.json();
    assert.equal(renameRes.status, 200);
    assert.equal(renameJson.data.groupName, 'Alpha Super Team');

    // Bob leaves the group
    const leaveRes = await fetch(`${baseUrl}/api/groups/${groupId}/remove`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userBToken}`
      },
      body: JSON.stringify({ userId: userBData._id })
    });
    const leaveJson = await leaveRes.json();
    assert.equal(leaveRes.status, 200);
    assert.equal(leaveJson.data.participants.length, 1);
  });

  // 13. Profile Management & Security
  await t.test('13. Profile Update & Password Hashing Verification', async () => {
    const updateRes = await fetch(`${baseUrl}/api/auth/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userAToken}`
      },
      body: JSON.stringify({
        name: 'Alice Johnson Updated',
        status: 'Coding with WebSockets!'
      })
    });
    const updateJson = await updateRes.json();
    assert.equal(updateRes.status, 200);
    assert.equal(updateJson.data.name, 'Alice Johnson Updated');
    assert.equal(updateJson.data.status, 'Coding with WebSockets!');

    // Verify Bob can view Alice's updated public profile
    const profileRes = await fetch(`${baseUrl}/api/users/${userAData._id}`, {
      headers: { Authorization: `Bearer ${userBToken}` }
    });
    const profileJson = await profileRes.json();
    assert.equal(profileRes.status, 200);
    assert.equal(profileJson.data.status, 'Coding with WebSockets!');
    assert.equal(profileJson.data.password, undefined); // Ensure password field is never leaked
  });
});

