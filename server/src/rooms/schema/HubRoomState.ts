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
  },
  'Player',
);

export type Player = SchemaType<typeof Player>;

export const HubRoomState = schema(
  {
    players: t.map(Player),
    playerIds: t.array('string'),
  },
  'HubRoomState',
);

export type HubRoomState = SchemaType<typeof HubRoomState>;
