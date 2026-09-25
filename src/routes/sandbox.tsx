import { Canvas } from '@react-three/fiber';
import { createFileRoute } from '@tanstack/react-router';
import { Suspense, useEffect, useRef, useState, type Ref } from 'react';
import {
  HeightfieldCollider,
  MeshCollider,
  Physics,
  RigidBody,
  TrimeshCollider,
} from '@react-three/rapier';
import {
  Box,
  Environment,
  Gltf,
  KeyboardControls,
  OrbitControls,
  PerspectiveCamera,
  PointerLockControls,
  Sphere,
} from '@react-three/drei';
import { Group, Mesh, Object3D, type Object3DEventMap } from 'three';
import {
  generateSoloNavMesh,
  type SoloNavMeshInput,
  type SoloNavMeshOptions,
} from 'navcat/blocks';
import { createNavMeshHelper, getPositionsAndIndices } from 'navcat/three';
import { useNavMesh } from '#/core/useNavMesh';
import { Player } from '#/components/CharacterController';
export const Route = createFileRoute('/sandbox')({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <>
      <Canvas className="absolute top-0 left-0 w-full h-full bg-blue-300">
        <Suspense>
          <Physics debug>
            <Scene src="/ChaoSkyless.glb" />
          </Physics>
          {/* <PerspectiveCamera makeDefault fov={80} position={[-15, 100, 140]} /> */}
          {/* <OrbitControls target-y={30} /> */}
        </Suspense>
      </Canvas>
    </>
  );
}

function Scene({ src }: { src: string }) {
  const [scene, setScene] = useState<Object3D | null>(null);
  const [nav, helper] = useNavMesh(scene);
  const group = useRef<Object3D>(null);
  return (
    <>
      <Environment preset="sunset" />
      <KeyboardControls
        map={[
          { name: 'forward', keys: ['ArrowUp', 'w', 'W'] },
          { name: 'backward', keys: ['ArrowDown', 's', 'S'] },
          { name: 'left', keys: ['ArrowLeft', 'a', 'A'] },
          { name: 'right', keys: ['ArrowRight', 'd', 'D'] },
          { name: 'jump', keys: ['Space'] },
          { name: 'sprint', keys: ['Shift'] },
        ]}
      >
        <Player position={[0, 40, 0]} />
        <PointerLockControls makeDefault />
      </KeyboardControls>
      <group ref={group}>
        <RigidBody colliders={'cuboid'} linearVelocity={[0, -150, 0]} mass={50}>
          <Box position={[-210, 300, -130]} scale={10} />
        </RigidBody>
        <RigidBody colliders={`ball`} linearVelocity={[0, -50, 0]} mass={20}>
          <Sphere position={[-205, 300, -130]} scale={20} />
        </RigidBody>
        <RigidBody type="fixed" colliders="trimesh">
          <Gltf src={src} ref={setScene}>
            {/* {helper && <primitive object={helper?.object} />} */}
          </Gltf>
        </RigidBody>
      </group>
    </>
  );
}
