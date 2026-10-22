import { schema, t, type SchemaType } from '@colyseus/schema';

/**
 * Per-client wire input, declared with `defineInput()` on the server.
 * The client never imports this — `room.input()` resolves the schema from
 * the join handshake automatically.
 */
export const AvatarInput = schema({
  forward: t.boolean(),
  backward: t.boolean(),
  left: t.boolean(),
  right: t.boolean(),
  //   sprint: t.boolean(),
  jump: t.boolean(),
  //   angle: t.float32(),
});

export type AvatarInput = SchemaType<typeof AvatarInput>;
