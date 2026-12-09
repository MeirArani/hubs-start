import { HubsRoom } from '#/colyseus/rooms/HubRoom';
import { defineRoom, defineServer, WebSocketTransport } from 'colyseus';
import express from "express";
import { createServer } from 'http';
import cors from "cors";

const app = express();
app.use(cors());
const httpServer = createServer(app);

export const colyseusServer = defineServer({
  rooms: {
    hubs_room: defineRoom(HubsRoom).enableRealtimeListing(),
  },
  transport: new WebSocketTransport({
    host: "0.0.0.0",
    server: httpServer
  }),
});
