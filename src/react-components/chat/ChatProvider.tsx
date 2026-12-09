import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {socket} from "#/socket.client"

interface Chat {
  _id: string;
}

interface TypingData {
  userId: string;
  chatId: string;
  userName: string;
}

interface ChatContextType {
  selectedChat: Chat | null;
  selectChat: (chat: Chat) => void;
  startTyping: () => void;
  stopTyping: () => void;
  typingUsers: Omit<TypingData, 'chatId'>[];
}

export const ChatContext = createContext<ChatContextType | undefined>(
  undefined,
);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const [typingUsers, setTypingUsers] = useState<
    { userId: string; userName: string }[]
  >([]);
  const isInitialized = useRef(false);

  // initialize socket connection once
  useEffect(() => {
    if (isInitialized.current) return;

    const handleError = (error: any) => {
      console.error('Socket error:', error);
    };

    if (!socket.connected) {
      console.log('Connecting socket...');
      socket.connect();
    }

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    socket.on('app_error', handleError);

    isInitialized.current = true;

    return () => {
      if (socket.connected) {
        socket.off('connect');
        socket.off('disconnect');
        socket.off('app_error', handleError);
        socket.disconnect();
        isInitialized.current = false;
      }
    };
  }, []);

  // Typing Indicators
  useEffect(() => {
    if (!selectedChat) return;

    const handleUserStartedTyping = (data: TypingData) => {
      if (data.chatId !== selectedChat._id) return;

      setTypingUsers((prev) => {
        if (!prev.some((user) => user.userId === data.userId)) {
          return [...prev, { userId: data.userId, userName: data.userName }];
        }
        return prev;
      });
    };

    const handleUserStoppedTyping = (data: Omit<TypingData, 'userName'>) => {
      if (data.chatId !== selectedChat._id) return;

      setTypingUsers((prev) =>
        prev.filter((user) => user.userId !== user.userId),
      );
    };

    socket.on('user-started-typing', handleUserStartedTyping);
    socket.on('user-stopped-typing', handleUserStoppedTyping);

    return () => {
      socket.off('user-started-typing', handleUserStartedTyping);
      socket.off('user-stopped-typing', handleUserStoppedTyping);
    };
  }, [selectedChat?._id]);

  const selectChat = useCallback(
    (chat: Chat) => {
      if (!socket.connected) {
        console.warn('Socket not connected. Cannot select chat.');
        return;
      }

      // leave previous chat room
      if (selectedChat?._id) {
        socket.emit('leave-chat', { chatId: selectedChat._id });
      }

      setSelectedChat(chat);
      socket.emit('join-chat', { chatId: chat._id });
    },
    [selectedChat],
  );

  const startTyping = useCallback(() => {
    if (!selectedChat) return;
    socket.emit('start-typing', { chatId: selectedChat._id });
  }, [selectedChat]);
  const stopTyping = useCallback(() => {
    if (!selectedChat) return;
    socket.emit('stop-typing', { chatId: selectedChat._id });
  }, [selectedChat]);

  return (
    <ChatContext.Provider
      value={{ selectedChat, selectChat, startTyping, stopTyping, typingUsers }}
    ></ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error('useChat must be used within ChatProvider');
  }
  return context;
}
