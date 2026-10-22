import {
  RapierRigidBody,
  RigidBody,
  RapierCollider,
  CapsuleCollider,
} from '@react-three/rapier';
import { useRef, useEffect } from 'react';
import { Vector3, Group, Mesh, BufferGeometry, Material } from 'three';

import { useFrame, type ThreeElements } from '@react-three/fiber';
import { Capsule } from '@react-three/drei';
import { useEntityInstance, usePredict } from '#/routes/scratch';

export default function RemoteAvatar({
  playerId,
  ...rest
}: { playerId: any } & ThreeElements['group']) {
  const players = useEntityInstance((s) => s.players);
  const me = players?.get(playerId) as any;
  console.log(me);
  const characterRigidBody = useRef<RapierRigidBody>(null!);
  const characterColliderRef = useRef<RapierCollider>(null!);
  const groupRef = useRef<Group>(null);
  const skin = useRef<Mesh<BufferGeometry, Material>>(null);

  const predict = usePredict();
  const simRef = useRef<any>(null);

  useEffect(() => {
    if (!predict) return;
    if (!skin.current) return;
    if (!characterRigidBody.current) return;
    if (simRef.current) return;

    return () => {
      predict.dispose();
    };
  }, [predict]);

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

  console.log('Remote Re-render');
  return (
    <>
      <group ref={groupRef}>
        <RigidBody
          {...rest}
          ref={characterRigidBody}
          colliders={false}
          type="kinematicPosition"
          enabledRotations={[false, false, false]}
        >
          <Capsule ref={skin} args={[0.5, 1.6]} position-y={0.2}>
            <arrowHelper
              args={[new Vector3(0, 0, 1), undefined, 1.5, undefined, 1, 0.25]}
            />
          </Capsule>
          <meshBasicMaterial color={'red'} />
          <CapsuleCollider ref={characterColliderRef} args={[1, 0.5]} />
        </RigidBody>
      </group>
    </>
  );
}
