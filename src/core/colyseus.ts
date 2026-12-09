import { Client } from '@colyseus/sdk';
import type { colyseusServer } from '../../colyseus-server';
import type { HubsRoom } from '../colyseus/rooms/HubRoom';
import { createRoomContext } from '@colyseus/react';

export const client = new Client<typeof colyseusServer>('wss://stream.xr.icer.kyushu-u.ac.jp');
export const {
  RoomProvider,
  useRoom,
  useRoomState,
  useRoomMessage,
  useSessionEntity,
  useEntityInstance,
  useAttachAll,
  useInput,
  usePredict,
  usePredictLoop,
} = createRoomContext<HubsRoom>({ predict: { mode: 'lerp', delay: 100 } });
