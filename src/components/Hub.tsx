import Scene from '#/components/Scene';
import { Environment, OrbitControls } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import { Suspense } from 'react';
import EntityRoot from './EntityRoot';
import { useSelector } from '@tanstack/react-store';
import { store } from '#/store/store';
import EntryRoot from './EntryRoot';
import SpectateRoot from './SpectateRoot';

export default function Hub() {
  return (
    <>
      <Suspense>
        <Physics timeStep={1 / 30} paused>
          <Scene src="/ChaoSkyless.glb" />
          <EntityRoot />
        </Physics>
        <Environment preset="forest" />
      </Suspense>
    </>
  );
}
