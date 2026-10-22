import { Canvas } from '@react-three/fiber';
import { ClientOnly, createFileRoute } from '@tanstack/react-router';
import { createContext, Suspense, useEffect, useRef, useState } from 'react';
import { Physics, RigidBody } from '@react-three/rapier';
import {
  Box,
  Environment,
  Gltf,
  KeyboardControls,
  PointerLockControls,
  Sphere,
} from '@react-three/drei';
import { Mesh, Object3D } from 'three';
import { useNavMesh } from '#/core/useNavMesh';
import { Player } from '#/components/CharacterController';
import type { NavMesh } from 'navcat';
import type { HubRoomState } from '../../server/src/rooms/schema/HubRoomState';
import { createRoomContext } from '@colyseus/react';
import { Client } from '@colyseus/sdk';
import { TickRate } from '../../server/src/rooms/HubRoom';
export const Route = createFileRoute('/sandbox')({
  component: RouteComponent,
});

const client = new Client('ws://localhost:2567');

export const {
  RoomProvider,
  useRoom,
  useRoomState,
  useRoomMessage,
  useSessionEntity,
  useAttachAll,
  useInput,
  usePredict,
  usePredictLoop,
} = createRoomContext<HubRoomState>({});

function RouteComponent() {
  // const players = useRoomState((s: any) => s?.players);
  useAttachAll('players', { mode: 'lerp', fields: ['x', 'y', 'z'] });
  useAttachAll('players', { mode: 'lerp', fields: ['heading'], angle: true });

  return (
    <>
      <ClientOnly>
        <Canvas className="absolute top-0 left-0 w-full h-full bg-blue-900">
          <Suspense>
            <Physics debug timeStep={1 / TickRate} gravity={[0, -9.81, 0]}>
              <Scene src="/ChaoSkyless.glb" />
            </Physics>
            {/* <PerspectiveCamera makeDefault fov={80} position={[-15, 100, 140]} /> */}
            {/* <OrbitControls target-y={30} /> */}
          </Suspense>
        </Canvas>
      </ClientOnly>
    </>
  );
}

interface MouseControls {
  left: boolean;
  right: boolean;
  middle: boolean;
}

interface SandboxContext {
  scene?: Object3D;
  navMesh?: NavMesh;
}

export const SandboxContext = createContext<SandboxContext>({});

function Scene({ src }: { src: string }) {
  const [scene, setScene] = useState<Object3D | null>(null);
  const [teleporting, setTeleporting] = useState(false);
  const [debugView, _] = useState(false);
  const player = useRef<Object3D>(null);
  const mouse = useRef<MouseControls>({
    left: false,
    right: false,
    middle: false,
  });
  const [nav, helper] = useNavMesh();
  const group = useRef<Object3D>(null);

  useEffect(() => {
    const downHandler = (e: MouseEvent) => {
      switch (e.button) {
        case 0: {
          mouse.current.left = true;
          break;
        }
        case 1: {
          mouse.current.middle = true;
          break;
        }
        case 2: {
          mouse.current.right = true;
          //   setTeleporting(true);
          break;
        }
      }
    };
    const upHandler = (e: MouseEvent) => {
      switch (e.button) {
        case 0: {
          mouse.current.left = false;
          break;
        }
        case 1: {
          mouse.current.middle = false;
          break;
        }
        case 2: {
          //   setTeleporting(false);
          mouse.current.right = false;
        }
      }
    };
    window.addEventListener('mousedown', downHandler, { passive: true });
    window.addEventListener('mouseup', upHandler, { passive: true });

    return () => {
      window.removeEventListener('mousedown', downHandler);
      window.removeEventListener('mouseup', upHandler);
    };
  }, []);

  useEffect(() => {
    if (!scene) return;
    if (!debugView) return;
    scene.traverse((obj) => {
      console.log(obj.type);
      if (obj instanceof Mesh) {
        obj.material.transparent = true;
        obj.material.opacity = 0;
      }
    });
  }, [scene]);
  return (
    <>
      <SandboxContext
        value={{ scene: scene || undefined, navMesh: nav?.navMesh }}
      >
        <Environment preset="sunset" />
        <KeyboardControls
          map={[
            { name: 'forward', keys: ['ArrowUp', 'w', 'W'] },
            { name: 'backward', keys: ['ArrowDown', 's', 'S'] },
            { name: 'left', keys: ['ArrowLeft', 'a', 'A'] },
            { name: 'right', keys: ['ArrowRight', 'd', 'D'] },
            { name: 'jump', keys: ['Space'] },
            { name: 'sprint', keys: ['Shift'] },
            { name: 'teleport', keys: ['t', 'T'] },
          ]}
        >
          <Player position={[0, 10, 0]} ref={player} />
          <PointerLockControls makeDefault />
        </KeyboardControls>
        <group ref={group}>
          {/* <RigidBody
            colliders={'cuboid'}
            linearVelocity={[0, -150, 0]}
            mass={50}
          >
            <Box position={[-210, 300, -130]} scale={10} />
          </RigidBody>
          <RigidBody colliders={`ball`} linearVelocity={[0, -50, 0]} mass={20}>
            <Sphere position={[-205, 300, -130]} scale={20} />
          </RigidBody>
          {helper && (
            <primitive
              object={helper?.object}
              position={[0, 0, 0]}
              visible={false}
            />
          )} */}

          <RigidBody type="fixed" colliders="trimesh">
            <Gltf src={src} ref={setScene}>
              {/* <arrowHelper length={10} origin={[0, 5, -10]} scale={10} /> */}
            </Gltf>
          </RigidBody>
        </group>
      </SandboxContext>
    </>
  );
}
