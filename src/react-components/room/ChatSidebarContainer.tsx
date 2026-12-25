import React, {
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect,
} from 'react';
import { StartChatContext } from './StartChatContext';
import { useRole } from './hooks/useRole';
import { useMaintainScrollPosition } from '../misc/useMaintainScrollPosition';
import { MaxMessageLength } from '#/utils/chat-message-utils';
import {
  ChatInput,
  ChatLengthWarning,
  ChatMessageGroup,
  ChatMessageList,
  ChatSidebar,
  PermissionMessageGroup,
  SendMessageButton,
  SpawnMessageButton,
  SystemMessage,
} from './ChatSidebar';
import { m } from '#/paraglide/messages';
import { PermissionNotification } from './PermissionNotifications';
import { useRoom } from '#/core/colyseus';
import { useSelector } from '@tanstack/react-store';
import { store } from '#/store/store';

export interface ChatSidebarContainerProps {
  canSpawnMessages?: boolean;
  presences: unknown;
  occupantCount: number;
  initialValue?: string;
  autoFocus?: boolean;
  onClose: () => void;
}

export default function ChatSidebarContainer({
  canSpawnMessages,
  presences,
  occupantCount,
  initialValue,
  autoFocus,
  onClose,
}: ChatSidebarContainerProps) {
  const { messageGroups, sendMessage, setMessagesRead } =
    useContext(StartChatContext);
  const [onScrollList, listRef, scrolledToBottom] =
    useMaintainScrollPosition(messageGroups);
  const [message, setMessage] = useState(initialValue || '');
  const [isCommand, setIsCommand] = useState(false);
  const textChat = useSelector(store, (state) => state.permissions.text_chat);
  const isMod = useRole({ role: 'owner' });
  const textChatEnabled = useSelector(
    store,
    (state) => state.hub.permissions.text_chat,
  );
  const typingTimeoutRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const { room } = useRoom();

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement
        )
      )
        return;

      setIsCommand(e.target.value.startsWith('/'));
      if (!textChat && !isCommand) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (e.target.value.length <= MaxMessageLength) {
          setMessage('');

          if (e.target.value.trim().length > 0) {
            sendMessage(e.target.value);

            console.log(
              'Trying to send message',
              e.target.value.trim().length > 0,
            );
            if (room && e.target.value.trim().length > 0)
              room.send('sendChatMessage', {
                body: e.target.value,
              });

            // intentionally only doing this on "enter" press and not clicking of send button
            if (e.target.value.startsWith('/')) {
              onClose();
            }
          }
        }
      }
      clearTimeout(typingTimeoutRef.current);
    },
    [sendMessage, setMessage, onClose, textChat, isCommand],
  );

  const onSendMessage = useCallback(() => {
    setMessage('');
    console.log(`Trying to send message ${message.trim()}`);
    if (message.trim().length <= 0) return;

    sendMessage(message.substring(0, MaxMessageLength));
    if (room)
      room.send('sendChatMessage', {
        body: message.substring(0, MaxMessageLength),
      });
  }, [message, sendMessage, setMessage]);

  const onSpawnMessage = () => {
    // REIMP
    //spawnChatMessage(message);
    setMessage('');
  };

  const onSelectEmoji = useCallback(
    ({
      emoji,
      pickerRemainedOpen,
    }: {
      emoji: string;
      pickerRemainedOpen: boolean;
    }) => {
      setMessage((message) => message + emoji);
      // If the picker remained open, avoid selecting the input so that the
      // user can keep picking emojis.
      if (!pickerRemainedOpen) inputRef.current?.select();
    },
    [setMessage, inputRef],
  );

  useEffect(() => {
    if (!autoFocus) return;
    if (!inputRef.current) return;

    inputRef.current.focus();
    const len = inputRef.current.value.length;
    inputRef.current?.setSelectionRange(len, len);
    // We only want this effect to run on initial mount even if autoFocus were to change.
    // This does not happen in practice, but this is more correct.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (scrolledToBottom && setMessagesRead) {
      setMessagesRead();
    }
  }, [messageGroups, scrolledToBottom, setMessagesRead]);

  // REIMP
  //     const discordBridges = discordBridgesForPresences(presences);
  //     const discordSnippet = discordBridges.map((ch) => '#' + ch).join(', ');
  //     let placeholder;

  //   if (occupantCount <= 1) {
  //     if (discordBridges.length === 0) {
  //       placeholder = intl.formatMessage(chatSidebarMessages['emmptyRoom']);
  //     } else {
  //       placeholder = intl.formatMessage(chatSidebarMessages['emmptyRoomBot'], {
  //         discordChannels: discordSnippet,
  //       });
  //     }
  //   } else {
  //     if (discordBridges.length === 0) {
  //       placeholder = intl.formatMessage(chatSidebarMessages['occupants'], {
  //         discordChannels: discordSnippet,
  //         occupantCount: occupantCount - 1,
  //       });
  //     } else {
  //       placeholder = intl.formatMessage(chatSidebarMessages['occupantsAndBot'], {
  //         discordChannels: discordSnippet,
  //         occupantCount: occupantCount - 1,
  //       });
  //     }
  //   }

  const isOverMaxLength = message.length > MaxMessageLength;
  const isDisabled = message.length === 0 || isOverMaxLength || !textChat;

  return (
    <ChatSidebar onClose={onClose}>
      <ChatMessageList ref={listRef} onScroll={onScrollList}>
        {messageGroups.map((entry) => {
          const { id, systemMessage, type } = entry;
          if (systemMessage) return <SystemMessage key={id} {...entry} />;
          if (type === 'permission')
            return <PermissionMessageGroup key={id} {...entry} />;
          return <ChatMessageGroup key={id} {...entry} />;
        })}
      </ChatMessageList>
      {!textChat && <PermissionNotification permission={'text_chat'} />}
      {!textChatEnabled && isMod && (
        <PermissionNotification permission={'text_chat'} isMod={true} />
      )}
      <ChatInput
        id="chat-input"
        ref={inputRef}
        onKeyDown={onKeyDown}
        onChange={(e) => setMessage(e.target.value)}
        placeholder={''}
        value={message}
        isOverMaxLength={isOverMaxLength}
        warning={
          <>
            {message.length + 50 > MaxMessageLength && (
              <ChatLengthWarning
                messageLength={message.length}
                maxLength={MaxMessageLength}
              />
            )}
          </>
        }
        afterInput={
          <>
            <SendMessageButton
              onClick={onSendMessage}
              as={'button'}
              disabled={isDisabled && isCommand}
              title={
                isDisabled && !isCommand
                  ? m['chat-sidebar-container.input-send-button.disabled']()
                  : undefined
              }
            />

            {canSpawnMessages && (
              <SpawnMessageButton
                disabled={isDisabled}
                onClick={onSpawnMessage}
                title={
                  isDisabled
                    ? m['chat-sidebar-container.input-send-button.disabled']()
                    : undefined
                }
              />
            )}
          </>
        }
      />
    </ChatSidebar>
  );
}
