import VoiceManager from '#/components/VoiceManager';
import Scene from '#/scratch/Scene';
import { store } from '#/store/store';
import { Environment } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { useSelector } from '@tanstack/react-store';
import { Suspense } from 'react';

export default function Hub() {
  return (
    <>
      <Canvas className="absolute top-0 left-0 w-full h-full" id="three-canvas">
        <Suspense>
          <Physics debug timeStep={1 / 30} paused>
            <Scene src="/ChaoSkyless.glb" />
          </Physics>
          <Environment preset="forest" />
        </Suspense>
      </Canvas>
      <VoiceManager />
    </>
  );
}
