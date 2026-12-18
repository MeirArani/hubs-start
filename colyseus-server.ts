import { db } from '#/colyseus/db';
import { HubsRoom } from '#/colyseus/rooms/HubRoom';
import { defineRoom, defineServer, WebSocketTransport } from 'colyseus';

export const colyseusServer = defineServer({
  database: db,
  rooms: {
    hubs_room: defineRoom(HubsRoom).enableRealtimeListing(),
  },
  transport: new WebSocketTransport({}),
});
