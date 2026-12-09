import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { useRole } from './hooks/useRole';
import useSocket from '#/hooks/useSocket';
import { isReadableMessage } from '../../../socket-types';
import type { MessageEventServer } from '../../../socket-types';
import { useRoom, useRoomState } from '#/core/colyseus';

type ChatContextValuesT = {
  messageGroups: Array<any>;
  sendMessage: (message: any) => void;
  unreadMessages?: boolean;
  setMessagesRead?: () => void;
};

type NewMessageT = {
  [x: string]: any;
  type: string;
  name: string;
  sent: boolean;
  sessionId: string;
  messages: Array<NewMessageT>;
};

export const StartChatContext = createContext<ChatContextValuesT>({
  messageGroups: [],
  sendMessage: (message) => {},
});

let uniqueMessageId = 0;

const NEW_MESSAGE_GROUP_TIMEOUT = 1000 * 60;

// Generates a new Message group if
// 1) There are no previous messages
// 2) If the sender if different from the previous message
// 3) If the type is different from the previous type
// 4) If enough time has elapsed
function shouldCreateNewMessageGroup(
  messageGroups: Array<NewMessageT>,
  newMessage: MessageEventServer,
  now: number,
) {
  if (messageGroups.length === 0) {
    return true;
  }

  const lastMessageGroup = messageGroups[messageGroups.length - 1];

  if (
    lastMessageGroup.senderSessionId !== newMessage.sessionId ||
    lastMessageGroup.sender !== newMessage.name
  ) {
    return true;
  }
  if (lastMessageGroup.type !== newMessage.type) {
    return true;
  }

  const lastMessage =
    lastMessageGroup.messages[lastMessageGroup.messages.length - 1];

  return now - lastMessage.timestamp > NEW_MESSAGE_GROUP_TIMEOUT;
}

function processChatMessage(
  messageGroups: Array<any>,
  newMessage: MessageEventServer,
) {
  const now = Date.now();
  const { name, sent, sessionId, ...messageProps } = newMessage;

  if (shouldCreateNewMessageGroup(messageGroups, newMessage, now)) {
    return [
      ...messageGroups,
      {
        id: uniqueMessageId++,
        timestamp: now,
        sent,
        sender: name,
        senderSessionId: sessionId,
        messages: [{ id: uniqueMessageId++, timestamp: now, ...messageProps }],
        type: newMessage.type,
      },
    ];
  }

  const lastMessageGroup = messageGroups.pop();
  lastMessageGroup.messages = [
    ...lastMessageGroup.messages,
    { id: uniqueMessageId++, timestamp: now, ...messageProps },
  ];

  return [...messageGroups, { ...lastMessageGroup }];
}

// Returns the new message groups array when we receive a message.
// If the message is ignored, we return the original message group array.
function updateMessageGroups(
  messageGroups: Array<any>,
  newMessage: MessageEventServer,
) {
  switch (newMessage.type) {
    case 'join':
    case 'entered':
    case 'leave':
    case 'displayNameChanged':
    case 'sceneChanged':
    case 'hubNameChanged':
    case 'hubChanged':
    case 'log':
      return [
        ...messageGroups,
        {
          id: uniqueMessageId++,
          systemMessage: true,
          timestamp: Date.now(),
          ...newMessage,
        },
      ];
    case 'chat':
    case 'image':
    case 'photo':
    case 'video':
    case 'permission':
      return processChatMessage(messageGroups, newMessage);
    default:
      return messageGroups;
  }
}

interface ChatMessage {
  sessionId: string;
  displayName: string;
  body: string;
  timestamp: number;
}
interface ChatLog extends Readonly<Array<ChatMessage>> {}

function processChatLog(chatLog: ChatLog | undefined, localId?: string) {
  if (!chatLog) return [];
  let messageGroups: Array<NewMessageT> = [];

  chatLog.forEach((msg) => {
    messageGroups = processChatMessage(messageGroups, {
      name: msg.displayName,
      sent: msg.sessionId === localId,
      sessionId: msg.sessionId,
      type: 'chat',
      body: msg.body,
    });
  });
  return messageGroups;
}

type StartChatContextProviderPropsT = {
  children: ReactNode;
};

export function StartChatContextProvider({
  children,
}: StartChatContextProviderPropsT) {
  // const [messageGroups, setMessageGroups] = useState<Array<NewMessageT>>([]);
  const [unreadMessages, setUnreadMessages] = useState<boolean>(false);
  const isMod = useRole({ role: 'owner' });
  const chatLog = useRoomState((state) => state.chatLog);
  const { room } = useRoom();
  const messageGroups: Array<NewMessageT> = processChatLog(
    chatLog,
    room?.sessionId,
  );

  useEffect(() => {
    // console.log('MESSASGE GROUPS UPDATED', messageGroupsRef.current);
    // messageGroupsRef.current = messageGroups;
  }, [messageGroups]);

  // const socket = useSocket();

  // const onNewMessage = (newMessage: MessageEventServer) => {
  //   newMessage.sent =
  //     newMessage.sessionId != undefined && newMessage.sessionId == socket.id;
  //   setMessageGroups((messages) => updateMessageGroups(messages, newMessage));
  // };
  // useEffect(() => {
  //   socket.on('message', onNewMessage);
  //   return () => {
  //     socket.off('message', onNewMessage);
  //   };
  // }, [setMessageGroups, setUnreadMessages, isMod]);

  const sendMessage = useCallback((message: string) => {
    // if (!socket.id) return;
    // socket.emit('message', {
    //   body: message,
    //   type: 'chat',
    // });
  }, []);

  const setMessagesRead = useCallback(() => {
    setUnreadMessages(false);
  }, [setUnreadMessages]);

  return (
    <StartChatContext.Provider
      value={{ messageGroups, unreadMessages, sendMessage, setMessagesRead }}
    >
      {children}
    </StartChatContext.Provider>
  );
}
