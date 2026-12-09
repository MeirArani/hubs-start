import {
  ClientOnly,
  createFileRoute,
  useNavigate,
} from '@tanstack/react-router';
import { ThemeProvider } from '#/react-components/styles/theme';
import UIRoot from '#/react-components/UIRoot';
import HubChannel from '#/core/hub-channel';
import { DummyPermissions } from '#/utils/dummy';
import { App } from '#/core/app';
import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { HubContext } from '#/react-components/context/HubsContext';
import type { Hub } from '#/core/hub';
import { Environment, Html, useProgress } from '@react-three/drei';
import { z } from 'zod';
import { zodValidator } from '@tanstack/zod-adapter';
import type { HubRoomState } from '../../server/src/rooms/schema/HubRoomState';
import { Physics } from '@react-three/rapier';
import Scene from '#/scratch/Scene';
import { client, RoomProvider } from '#/core/colyseus';
import ConnectionManager from '#/components/ConnectionManager';
import { useSelector } from '@tanstack/react-store';
import { store } from '#/store/store';

const HubSearchParams = z.object({
  hub_invite_id: z.string().optional().catch(''),
  embed_token: z.string().optional().catch(''),
  debugLocalScene: z.boolean().optional().catch(false),
  waypoint: z.string().optional().catch(''),
});

type HubSearchParams = z.infer<typeof HubSearchParams>;

export const Route = createFileRoute('/$hubId')({
  component: RouteComponent,
  ssr: false,
  validateSearch: zodValidator(HubSearchParams),
});

function RouteComponent() {
  window.APP = new App();
  const { hubId } = Route.useParams();
  const hub: Hub = {
    allow_promotion: false,
    description: 'Dummy Hub for testing purposes only!!',
    entry_code: 0,
    entry_mode: 'allow',
    host: 'localhost',
    hub_id: Route.useParams().hubId,
    lobby_count: 20,
    member_count: 10,
    member_permissions: DummyPermissions,
    name: 'Dummy Room',
    port: 444,
    room_size: 20,
    scene: {
      account_id: 'myrrh',
      allow_promotion: true,
      allow_remixing: true,
      attributions: {
        content: [],
        creator: 'Me :)',
      },
      description: 'Cool test scene',
      model_url: '',
      name: 'Test Name',
      project_id: 'dummy',
      scene_id: 'dummy',
      scene_project_url: '',
      screenshot_url:
        'https://metaveq.icer.kyushu-u.ac.jp/files/7d8d6a2e-eaa6-458a-8658-c54eaab302a9.jpg',
      type: 'scene_listing',
      url: '',
    },
    topics: [],
    turn: { enabled: false },
    user_data: null,
    embed_token: 'testToken',
  };

  return (
    <ClientOnly>
      <RoomProvider
        connect={() =>
          client.joinOrCreate<HubRoomState>('hubs_room', { roomId: hubId })
        }
      >
        <ConnectionManager>
          <ThemeProvider>
            <HubContext
              value={{
                hub,
                hubChannel: new HubChannel('test'),
                scene: null!,
              }}
            >
              <div className="support-root"></div>
              <Canvas
                className="absolute top-0 left-0 w-full h-full"
                id="three-canvas"
              >
                <Suspense>
                  <Physics debug timeStep={1 / 30} paused>
                    <Scene src="/ChaoSkyless.glb" />
                  </Physics>
                  <Environment preset="forest" />
                  {/* <OrbitControls /> */}
                </Suspense>
              </Canvas>

              <div id="ui-root">
                <UIRoot />
              </div>
              <div id="canvas-container"></div>
            </HubContext>
          </ThemeProvider>
        </ConnectionManager>
      </RoomProvider>
    </ClientOnly>
  );
}

function Loader() {
  const { progress } = useProgress();
  return <Html center>{progress} % loaded</Html>;
}
