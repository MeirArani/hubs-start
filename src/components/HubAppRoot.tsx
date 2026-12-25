import type { HubRoomState } from '#/colyseus/rooms/schema/HubRoomState';
import { client, RoomProvider } from '#/core/colyseus';
import { ThemeProvider } from '#/react-components/styles/theme';
import UIRoot from '#/react-components/UIRoot';
import { ClientOnly, getRouteApi } from '@tanstack/react-router';
import HubCanvasRoot from './HubCanvasRoot';

export default function HubAppRoot() {
  const routeApi = getRouteApi('/$hubId');
  const { hubId } = routeApi.useParams();

  return (
    <ClientOnly>
      <ThemeProvider>
        <RoomProvider
          // @ts-ignore I have no idea what's causing this one
          connect={() =>
            client.joinOrCreate<HubRoomState>('hubs_room', { roomId: hubId })
          }
        >
          <HubCanvasRoot />
          <UIRoot />
        </RoomProvider>
      </ThemeProvider>
    </ClientOnly>
  );
}
