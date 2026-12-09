import type { RapierRigidBody, RapierCollider } from '@react-three/rapier';
import { RigidBody, CapsuleCollider } from '@react-three/rapier';
import { useRef, useMemo } from 'react';
import type { Group, Mesh, BufferGeometry, Material, SkinnedMesh } from 'three';

import { useFrame } from '@react-three/fiber';
import type { ThreeElements } from '@react-three/fiber';
import { Billboard, Text, useGLTF } from '@react-three/drei';
import {
  useEntityInstance,
  usePredict,
  useRoom,
  useRoomState,
} from '#/core/colyseus';
import { SkeletonUtils } from 'three-stdlib';
import { useSelector } from '@tanstack/react-store';
import { store } from '#/store/store';
import useSocket from '#/hooks/useSocket';

export default function RemoteAvatar({
  playerId,
  ...rest
}: { playerId: any } & ThreeElements['group']) {
  const me = useEntityInstance((state) => state.players.get(playerId)) as any;
  const metadata = useRoomState((state) => state.playerMetadata.get(playerId));

  const characterRigidBody = useRef<RapierRigidBody>(null!);
  const characterColliderRef = useRef<RapierCollider>(null!);
  const groupRef = useRef<Group>(null);
  const skin = useRef<Mesh<BufferGeometry, Material>>(null);

  const predict = usePredict();

  const gltf = useGLTF('/avatar.glb');
  const avatar = useMemo(() => SkeletonUtils.clone(gltf.scene), [gltf]);

  const rightHand = (avatar.children[0] as SkinnedMesh).skeleton.getBoneByName(
    'RightHand',
  );
  const leftHand = (avatar.children[0] as SkinnedMesh).skeleton.getBoneByName(
    'LeftHand',
  );
  if (rightHand) {
    rightHand.position.x = -0.25;
    rightHand.position.y = -0.25;
  }
  if (leftHand) {
    leftHand.position.x = 0.25;
    leftHand.position.y = -0.25;
  }

  // useEffect(() => {
  //   if (!predict) return;
  //   if (!skin.current) return;
  //   if (!characterRigidBody.current) return;
  //   return () => {
  //     predict.dispose();
  //   };
  // }, [predict]);

  useFrame(() => {
    if (!predict) return;
    if (!characterRigidBody.current) return;
    if (!skin.current) return;
    characterRigidBody.current.setTranslation(
      {
        x: predict.value(me, 'x'),
        y: predict.value(me, 'y'),
        z: predict.value(me, 'z'),
      },
      true,
    );
    characterRigidBody.current.setLinvel(
      {
        x: predict.value(me, 'vx'),
        y: predict.value(me, 'vy'),
        z: predict.value(me, 'vz'),
      },
      true,
    );
    skin.current.rotation.y = predict.value(me, 'heading');
  });

  return (
    <>
      <group ref={groupRef}>
        <RigidBody
          {...rest}
          ref={characterRigidBody}
          colliders={false}
          type="kinematicPosition"
          enabledRotations={[false, false, false]}
          collisionGroups={0x00010000}
        >
          <Billboard position-y={1.9}>
            <Text fontSize={0.3} outlineWidth={0.03}>
              {metadata?.displayName || 'guest'}
            </Text>
          </Billboard>
          <primitive object={avatar} ref={skin} scale={2} />
          <meshBasicMaterial color={'red'} />
          <CapsuleCollider ref={characterColliderRef} args={[1, 0.5]} />
        </RigidBody>
      </group>
    </>
  );
}
