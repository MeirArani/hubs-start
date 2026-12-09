const SystemMessage = [
  'join',
  'entered',
  'leave',
  'displayNameChanged',
  'sceneChanged',
  'hubNameChanged',
  'hubChanged',
  'log',
] as const;
const ReadableMessage = [
  'chat',
  'image',
  'photo',
  'video',
  'permission',
] as const;
export type SystemMessage = (typeof SystemMessage)[number];
export type ReadableMessage = (typeof ReadableMessage)[number];

export function isSystemMessage(msg: unknown): msg is SystemMessage {
  return SystemMessage.indexOf(msg as SystemMessage) != -1;
}

export function isReadableMessage(msg: unknown): msg is ReadableMessage {
  return ReadableMessage.indexOf(msg as ReadableMessage) != -1;
}

type MessageType = ReadableMessage | SystemMessage;

export interface MessageEventServer {
  name: string;
  sent: boolean;
  sessionId: string;
  type: MessageType;
  body: string;
}

export interface MessageEventClient {
  body: string;
  type: MessageType;
}

export interface DisplayNameChangedEvent {
  userId?: string;
  accountId: string;
}

export interface JoinedEvent {
  colyseusId?: string;
  avatarId?: string;
}

export interface LeaveEvent {
  accountId: string;
}

export interface WelcomeEvent {
  users: Record<
    string,
    {
      accountId: string;
      colyseusId?: string;
      userId?: string;
      pronouns?: string;
    }
  >;
}

export interface ServerToClientEvents {
  message: (msg: MessageEventServer) => void;
  displayNameChanged: (msg: DisplayNameChangedEvent) => void;
  leave: (msg: LeaveEvent) => void;
  welcome: (msg: WelcomeEvent) => void;
  join: (msg: { accountId: string; colyseusId?: string }) => void;
}

export interface ClientToServerEvents {
  join: (msg: JoinedEvent) => void;
  message: (msg: MessageEventClient) => void;
  displayNameChanged: (msg: DisplayNameChangedEvent) => void;
}

export interface InterServerEvents {}

export interface SocketData {}
