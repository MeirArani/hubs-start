import { schema, t, type SchemaType } from '@colyseus/schema';

export const Player = schema(
  {
    x: t.float32().default(0),
    y: t.float32().default(0),
    z: t.float32().default(0),
    vx: t.float32().default(0),
    vy: t.float32().default(0),
    vz: t.float32().default(0),
    heading: t
      .quantized({ min: -Math.PI, max: Math.PI, mode: 'wrap', bits: 16 })
      .default(0),
    // jumpTime: t.uint32().default(0),
    // holdingJump: t.boolean().default(false),
    jumping: t.boolean().default(false),
    grounded: t.boolean().default(false),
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
