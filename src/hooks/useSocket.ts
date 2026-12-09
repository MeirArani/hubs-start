import { connectSocket, disconnectSocket, socket } from '#/socket.client';
import { useEffect } from 'react';

// export default function useSocket(
//   callback: (activeSocket: typeof socket) => () => void,
//   deps: Array<any>,
// ) {
//   useEffect(() => {
//     connectSocket();
//     const dispose = callback(socket);
//     return () => {
//       dispose();
//     };
//   }, deps);

//   return socket;
// }

export default function useSocket() {
  useEffect(() => {
    connectSocket();
  });

  return socket;
}

export function useSocketId() {
  useEffect(() => {
    connectSocket();
  }, []);

  return socket.id;
}
