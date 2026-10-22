import TestScene from '#/components/physics/TestScene';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { createFileRoute } from '@tanstack/react-router';
import { Suspense } from 'react';

export const Route = createFileRoute('/controller')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <>
      <Canvas className="absolute top-0 left-0 w-full h-full bg-grey">
        <Suspense>
          <Physics debug timeStep={'vary'}>
            <TestScene />
          </Physics>
        </Suspense>
      </Canvas>
    </>
  );
}
