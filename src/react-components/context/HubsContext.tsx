import HubChannel from '#/core/hub-channel';
import { createContext } from 'react';
import type { ReactNode } from 'react';
import { DummyPermissions } from '#/utils/dummy';
import type { Scene } from 'aframe';
import type { Hub } from '#/core/hub';
import { useRoom, useRoomState, useSessionEntity } from '#/core/colyseus';
import { useSelector } from '@tanstack/react-store';
import { store } from '#/store/Store';

export interface HubContextParams {
  hub: Hub;
  hubChannel: HubChannel;
  scene: Scene | null;
}

const dummyHub: Hub = {
  allow_promotion: false,
  description: 'Dummy Hub for testing purposes only!!',
  entry_code: 0,
  entry_mode: 'allow',
  host: 'localhost',
  hub_id: 'dummy',
  lobby_count: 20,
  member_count: 10,
  member_permissions: DummyPermissions,
  port: 444,
  room_size: 20,
  topics: [],
  turn: { enabled: false },
  user_data: null,
  embed_token: 'testToken',
};

export const HubContext = createContext<HubContextParams>({
  hub: dummyHub,
  hubChannel: new HubChannel('test'),
  scene: null,
});

export default function HubProvider({
  hub,
  hubChannel,
  scene,
  children,
}: HubContextParams & { children: ReactNode }) {
  // const me = useSessionEntity('playerMetadata');
  // const players = useRoomState((state) => state.playerMetadata);
  // useSelector(store, (state) => ({...state, remoteProfiles: {}}))

  return (
    <HubContext
      value={{
        hub,
        hubChannel,
        scene,
      }}
    >
      {children}
    </HubContext>
  );
}
