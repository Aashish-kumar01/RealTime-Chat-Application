import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import { io as Client } from 'socket.io-client';
import { Server } from 'socket.io';
import { initSocket } from '../socket/socketHandler.js';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer;
let httpServer;
let ioServer;
let port;
let clientSocketA;
let clientSocketB;

test.before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  httpServer = http.createServer();
  ioServer = new Server(httpServer, {
    cors: { origin: '*' }
  });
  initSocket(ioServer);

  await new Promise((resolve) => {
    httpServer.listen(0, () => {
      port = httpServer.address().port;
      resolve();
    });
  });
});

test.after(async () => {
  if (clientSocketA) clientSocketA.disconnect();
  if (clientSocketB) clientSocketB.disconnect();
  ioServer.close();
  await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

test('Real-Time WebSocket Socket.IO Flow', async (t) => {
  const userA = { _id: new mongoose.Types.ObjectId().toString(), name: 'SocketAlice' };
  const userB = { _id: new mongoose.Types.ObjectId().toString(), name: 'SocketBob' };
  const conversationId = new mongoose.Types.ObjectId().toString();

  await t.test('1. Connect Client A and verify setup event', async () => {
    clientSocketA = Client(`http://127.0.0.1:${port}`);
    await new Promise((resolve) => {
      clientSocketA.on('connect', () => {
        clientSocketA.emit('setup', userA);
      });
      clientSocketA.on('connected', resolve);
    });
    assert.ok(clientSocketA.connected);
  });

  await t.test('2. Connect Client B and verify online status broadcast', async () => {
    clientSocketB = Client(`http://127.0.0.1:${port}`);
    
    const onlinePromise = new Promise((resolve) => {
      clientSocketA.on('user_online', (data) => {
        if (data.userId === userB._id) resolve(data);
      });
    });

    await new Promise((resolve) => {
      clientSocketB.on('connect', () => {
        clientSocketB.emit('setup', userB);
      });
      clientSocketB.on('connected', resolve);
    });

    const onlineData = await onlinePromise;
    assert.equal(onlineData.userId, userB._id);
  });

  await t.test('3. Join conversation room for both sockets', async () => {
    clientSocketA.emit('join_conversation', conversationId);
    clientSocketB.emit('join_conversation', conversationId);
    await new Promise((resolve) => setTimeout(resolve, 100));
  });

  await t.test('4. Real-time typing and stop_typing events deliver', async () => {
    const typingPromise = new Promise((resolve) => {
      clientSocketB.on('typing', (data) => {
        assert.equal(data.conversationId, conversationId);
        assert.equal(data.user._id, userA._id);
        resolve();
      });
    });

    clientSocketA.emit('typing', { conversationId, user: userA });
    await typingPromise;

    const stopTypingPromise = new Promise((resolve) => {
      clientSocketB.on('stop_typing', (data) => {
        assert.equal(data.conversationId, conversationId);
        resolve();
      });
    });

    clientSocketA.emit('stop_typing', { conversationId, user: userA });
    await stopTypingPromise;
  });

  await t.test('5. Real-time message exchange between User A and User B', async () => {
    const mockMessage = {
      _id: new mongoose.Types.ObjectId().toString(),
      content: 'Real-time WebSocket Test Message',
      sender: userA,
      conversation: {
        _id: conversationId,
        participants: [userA, userB]
      },
      createdAt: new Date().toISOString()
    };

    const receivePromise = new Promise((resolve) => {
      clientSocketB.on('receive_message', (msg) => {
        assert.equal(msg.content, 'Real-time WebSocket Test Message');
        assert.equal(msg.sender._id, userA._id);
        resolve();
      });
    });

    clientSocketA.emit('send_message', mockMessage);
    await receivePromise;
  });

  await t.test('6. User B disconnects and User A receives user_offline event', async () => {
    const offlinePromise = new Promise((resolve) => {
      clientSocketA.on('user_offline', (data) => {
        if (data.userId === userB._id) resolve(data);
      });
    });

    clientSocketB.disconnect();
    const offlineData = await offlinePromise;
    assert.equal(offlineData.userId, userB._id);
  });
});

