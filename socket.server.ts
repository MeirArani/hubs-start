import { Server } from 'socket.io';
import type {
  MessageEventClient,
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
  DisplayNameChangedEvent,
} from './socket-types';

const io = new Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>({});

interface User {
  accountId: string;
  userId?: string;
  pronouns?: string;
}
interface DB {
  users: Record<string, User>;
}

const db: DB = {
  users: {},
};

function addUser(id: string) {
  if (db.users[id]) {
    return;
  }
  db.users[id] = {
    accountId: id,
  };
}

function updateUser(user: User) {
  if (db.users[user.accountId]) {
    db.users[user.accountId] = user;
  }
}

function removeUser(id: string) {
  if (db.users[id]) {
    delete db.users[id];
  }
}

io.on('connection', async (socket) => {
  const onChatMessage = (msg: MessageEventClient) => {
    console.log(`New chat message: ${msg.body}`);
    io.to('room').emit('message', {
      name: socket.id,
      sent: true,
      sessionId: socket.id,
      type: msg.type,
      body: msg.body,
    });
  };

  const onDisplayNameChanged = (msg: DisplayNameChangedEvent) => {
    console.log(`User ${msg.accountId} display name changed: ${msg.userId}`);
    updateUser({ accountId: msg.accountId, userId: msg.userId });
    io.to('room').emit('displayNameChanged', msg);
  };

  console.log(`Connection: ${socket.id}`);
  await socket.join('room');
  addUser(socket.id);

  socket.on('join', (msg) => {
    console.log('USER JOIN', msg);
    io.to('room').emit('join', {
      accountId: socket.id,
    });
  });

  socket.emit('welcome', { users: db.users });

  socket.on('disconnect', () => {
    removeUser(socket.id);
    io.emit('leave', { accountId: socket.id });
  });

  socket.on('message', onChatMessage);
  socket.on('displayNameChanged', onDisplayNameChanged);
});

export default io;
