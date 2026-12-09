import type { Socket } from 'socket.io-client';
import { io } from 'socket.io-client';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
} from '../socket-types';

const URL = import.meta.env.PROD ? undefined : 'http://localhost:3000';

export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io(
  URL,
  {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  },
);

export const connectSocket = () => {
  if (!socket.connected) {
    socket.connect();
  }
};

export const disconnectSocket = () => {
  if (socket.connected) {
    socket.disconnect();
  }
};
