import { createRoomContext } from '@colyseus/react';
import type { HubsRoom } from '../../server/src/rooms/HubRoom';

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

export default function HubMain() {}
