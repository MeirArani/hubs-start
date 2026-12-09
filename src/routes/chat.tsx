import { connectSocket, disconnectSocket, socket } from '#/socket.client';
import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import type { ServerMessageData } from '../../socket.server';

export const Route = createFileRoute('/chat')({
  component: RouteComponent,
});

function RouteComponent() {
  const [isConnected, setIsConnected] = useState(false);
  const [transport, setTransport] = useState('N/A');
  const [message, setMessage] = useState('');
  const [chatLog, setChatLog] = useState<Array<ServerMessageData>>([]);

  useEffect(() => {
    connectSocket();
    if (socket.connected) {
      onConnect();
    }

    function onConnect() {
      setIsConnected(true);
      setTransport(socket.io.engine.transport.name);

      socket.io.engine.on('upgrade', (engineTransport) => {
        setTransport(engineTransport.name);
      });
    }

    function onDisconnect() {
      setIsConnected(false);
      setTransport('N/A');
    }

    function onChatMessage(msg: ServerMessageData) {
      // if (msg.user === socket.id) return;
      setChatLog((prev) => [...prev, msg]);
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('message', onChatMessage);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('message', onChatMessage);
      disconnectSocket();
    };
  }, []);

  const sendMessage = (msg: string) => {
    if (!socket.id) return;
    socket.emit('message', {
      body: msg,
      type: 'chat',
    });
  };

  const selfStyle = 'bg-chat-bubble-received text-black';
  const otherStyle = 'bg-chat-bubble-sent text-white';
  return (
    <div className="w-full h-full p-8">
      Hello "/chat"!
      <p> Status: {isConnected ? 'connected' : 'disconnected'}</p>
      <p>Transport: {transport}</p>
      {isConnected && (
        <div className="mt-4 border-2 w-128 h-256 flex flex-col">
          <div className="border-b-2 w-full grow flex flex-col gap-5 text-lg p-4">
            {chatLog.map((msg, i) => {
              const isSelf = msg.senderSessionId === socket.id;
              const date = new Date(msg.timestamp);

              return (
                <div
                  className={`flex flex-col gap-1 max-w-9/20 text-gray-500  whitespace-pre-wrap break-all ${isSelf ? 'self-end' : ''}`}
                >
                  <p className="text-sm">{`${msg.sender} | ${date.getHours()}:${date.getMinutes()}`}</p>
                  <p
                    className={`w-min-2 rounded-4xl whitespace-pre-wrap break-all w-fit px-4 py-3 ${isSelf ? selfStyle : otherStyle}`}
                    key={i}
                  >
                    {msg.message}
                  </p>
                </div>
              );
            })}
          </div>
          <form
            className="h-16 w-full flex"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(message);
              setMessage('');
            }}
          >
            <input
              className="h-full px-2 grow"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            ></input>
            <button className="w-1/7 h-full bg-blue text-white hover:text-gray-200 active:bg-blue-pressed">
              send
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
