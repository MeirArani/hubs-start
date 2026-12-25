import { schema, t } from '@colyseus/schema';
import type { SchemaType } from '@colyseus/schema';

export const Player = schema(
  {
    x: t.float32().default(0),
    y: t.float32().default(0),
    z: t.float32().default(0),
    vx: t.float32().default(0),
    vy: t.float32().default(0),
    vz: t.float32().default(0),
    heading: t
      .float32()
      // .quantized({ min: -Math.PI, max: Math.PI, mode: 'wrap', bits: 16 })
      .default(0),
    jumping: t.boolean().default(false),
    grounded: t.boolean().default(false),
    displayName: t.string().default('guest'),
    pronouns: t.string(),
  },
  'Player',
);

export const PlayerMetadata = schema(
  {
    displayName: t.string().default('guest'),
    pronouns: t.string(),
    spectating: t.boolean().default(false),
  },
  'PlayerMetadata',
);

export const ChatMessage = schema(
  {
    sessionId: t.string(),
    displayName: t.string(),
    timestamp: t.number(),
    body: t.string(),
  },
  'ChatMessage',
);

export type Player = SchemaType<typeof Player>;
export type PlayerMetadata = SchemaType<typeof PlayerMetadata>;
export type ChatMessage = SchemaType<typeof ChatMessage>;

export const HubRoomState = schema(
  {
    players: t.map(Player),
    playerMetadata: t.map(PlayerMetadata),
    playerIds: t.array('string'),
    chatLog: t.array(ChatMessage),
  },
  'HubRoomState',
);

export type HubRoomState = SchemaType<typeof HubRoomState>;
