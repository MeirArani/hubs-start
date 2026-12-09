import type { RapierRigidBody, RapierCollider } from '@react-three/rapier';
import { RigidBody, CapsuleCollider } from '@react-three/rapier';
import { useMemo } from 'react';
import type { RefObject } from 'react';
import type { Group, Mesh, BufferGeometry, Material, SkinnedMesh } from 'three';
import { DoubleSide } from 'three';
import { avatarControls, setAvatarControls } from '#/avatarControls';

import { useFrame } from '@react-three/fiber';
import type { ThreeElements } from '@react-three/fiber';
import {
  Billboard,
  PerspectiveCamera,
  Text,
  useGLTF,
  useKeyboardControls,
} from '@react-three/drei';
import {
  usePredictLoop,
  useRoom,
  useRoomState,
  useSessionEntity,
} from '#/core/colyseus';
import { useInputBuffer } from '@colyseus/react';
import { SkeletonUtils } from 'three-stdlib';
import type { InputHandle } from '@colyseus/sdk';
import { Leva } from 'leva';
import { useSelector } from '@tanstack/react-store';
import { store } from '#/store/store';

const NORMAL_FOV = 80;
const SPRINT_FOV = 105;

export interface AvatarProps {
  input: InputHandle | undefined;
  skin: RefObject<Mesh<BufferGeometry, Material> | null> | undefined;
  group: RefObject<Group | null> | undefined;
  collider: RefObject<RapierCollider> | undefined;
  rb: RefObject<RapierRigidBody> | undefined;
  // userData: { username: string };
}

export function Avatar({
  input,
  collider,
  rb,
  group,
  skin,
  ...rest
}: AvatarProps & ThreeElements['group']) {
  const [, getKeyboardControls] = useKeyboardControls();
  const jumpBuffer = useInputBuffer();
  const { room } = useRoom();
  if (!room) return <></>;

  const chatActive = useSelector(store, (state) => state.activity.chatActive);
  const acceptedProfile = useSelector(
    store,
    (state) => state.activity.hasAcceptedProfile,
  );
  const movementAllowed = !chatActive && acceptedProfile;

  const metadata = useRoomState((state) =>
    state.playerMetadata.get(room.sessionId),
  );

  console.log(useRoomState((state) => state.playerMetadata));

  const gltf = useGLTF('/avatar.glb');
  // Thanks to cloning being required, we have to do some sneaky stuff
  // Can't use the regular .clone() if there's a skinned mesh
  // Also can't use the <Clone/> drei component thanks to weird matrix lock-ups with rapierJS
  // So we make our own custom clone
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

  const drive = usePredictLoop(
    (steps) => {
      if (!input) return;
      for (let i = 0; i < steps; i++) {
        input.data.forward = avatarControls.forward;
        input.data.backward = avatarControls.backward;
        input.data.left = avatarControls.left;
        input.data.right = avatarControls.right;
        // input.data.sprint = avatarControls.sprint;
        input.data.jump = jumpBuffer.consume();
        // input.data.camHeading = three.camera.rotation.y;
        // input.data.skinHeading = 0;
        input.send();
      }
    },
    { external: true },
  );

  // Read and send Inputs
  useFrame((state) => {
    const { forward, backward, left, right, jump, sprint } =
      getKeyboardControls();
    if (jump && movementAllowed) jumpBuffer.press();
    const camRot = state.camera.rotation;
    setAvatarControls({
      forward: forward && movementAllowed,
      backward: backward && movementAllowed,
      left: left && movementAllowed,
      right: right && movementAllowed,
      jump: jump && movementAllowed,
      sprint: sprint && movementAllowed,
      camTheta: camRot.x,
      camPhi: camRot.y,
      camGamma: camRot.z,
    });
    drive();
  }, -1);
  return (
    <>
      <group ref={group}>
        <RigidBody
          {...rest}
          ref={rb}
          colliders={false}
          type="kinematicPosition"
          enabledRotations={[false, false, false]}
          collisionGroups={0x00010000}
        >
          <primitive object={avatar} ref={skin} scale={2}>
            <mesh position-y={1}>
              <planeGeometry args={[0.75, 0.33]} />
              <meshStandardMaterial
                color={'black'}
                side={DoubleSide}
                transparent
                opacity={0.0}
              />
            </mesh>
          </primitive>
          <Billboard position-y={1.9}>
            <Text fontSize={0.3} outlineWidth={0.03}>
              {metadata?.displayName || ''}
            </Text>
          </Billboard>
          <PerspectiveCamera
            makeDefault
            fov={NORMAL_FOV}
            position-y={1.6}
            position-z={4}
          ></PerspectiveCamera>
          <meshBasicMaterial color={'red'} />
          <CapsuleCollider ref={collider} args={[1, 0.5]} />
        </RigidBody>
      </group>
      <Leva hidden />
    </>
  );
}
