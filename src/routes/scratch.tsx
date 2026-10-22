import '@tanstack/react-start/client-only';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { ClientOnly, createFileRoute } from '@tanstack/react-router';
import Scene from '#/scratch/Scene';
import { Environment, OrbitControls } from '@react-three/drei';
import { Suspense, useEffect } from 'react';
import { Client } from '@colyseus/sdk';
import { type HubsRoom } from '../../server/src/rooms/HubRoom';
import { createRoomContext } from '@colyseus/react';
// import { TickRate } from '../../server/src/rooms/HubRoom';

export const Route = createFileRoute('/scratch')({
  component: RouteComponent,
  ssr: false,
});

const client = new Client('ws://localhost:2567');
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

function RouteComponent() {
  useAttachAll('players', {
    mode: 'lerp',
    fields: ['x', 'y', 'z', 'vx', 'vy', 'vz'],
  });

  useAttachAll('players', { mode: 'lerp', fields: ['heading'], angle: true });

  useEffect(() => {
    import('@colyseus/sdk/debug');
  });
  return (
    <>
      <ClientOnly>
        <RoomProvider connect={() => client.joinOrCreate('hubs_room')}>
          <Canvas>
            <Suspense>
              <Physics debug timeStep={1 / 30} paused>
                <Scene src="/ChaoSkyless.glb" />
              </Physics>
              <Environment preset="forest" />
              {/* <OrbitControls /> */}
            </Suspense>
          </Canvas>
        </RoomProvider>
      </ClientOnly>
    </>
  );
}
