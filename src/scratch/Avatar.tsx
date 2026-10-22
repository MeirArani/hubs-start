import {
  useRapier,
  RapierRigidBody,
  RigidBody,
  RapierCollider,
  CapsuleCollider,
} from '@react-three/rapier';
import { useRef, useEffect } from 'react';
import { Vector3, Group, Mesh, BufferGeometry, Material } from 'three';
import { avatarControls, setAvatarControls } from '#/avatarControls';

import { useFrame, type ThreeElements } from '@react-three/fiber';
import {
  Capsule,
  PerspectiveCamera,
  useKeyboardControls,
} from '@react-three/drei';
import {
  useInput,
  usePredict,
  usePredictLoop,
  useRoom,
  useSessionEntity,
} from '#/routes/scratch';
import { applyInput, type AvatarCommand } from '../../server/src/shared/sim';
import { useCharacterController } from '#/hooks/useCharacterController';
import { useInputBuffer } from '@colyseus/react';

const NORMAL_FOV = 80;
const SPRINT_FOV = 105;

export function Avatar(props: ThreeElements['group']) {
  const characterRigidBody = useRef<RapierRigidBody>(null!);
  const characterColliderRef = useRef<RapierCollider>(null!);
  const groupRef = useRef<Group>(null);
  const skin = useRef<Mesh<BufferGeometry, Material>>(null);
  const [, getKeyboardControls] = useKeyboardControls();
  const jumpBuffer = useInputBuffer();

  const controller = useCharacterController({
    characterRigidBody,
    characterColliderRef,
    groupRef,
    skin,
  });

  const { world, step } = useRapier();
  const predict = usePredict();
  const simRef = useRef<any>(null);
  const input = useInput();
  const { room } = useRoom();
  const me = useSessionEntity('players');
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

  useEffect(() => {
    if (!predict) return;
    if (!input) return;
    if (!controller.current) return;
    if (!skin.current) return;
    if (!characterRigidBody.current) return;
    if (!room) return;
    if (simRef.current) return;

    simRef.current = predict.sim({
      input,
      warnOnDivergence: 0.5,
      world: {
        world,
        step,
        characterRigidBody: characterRigidBody.current,
        controller: controller.current,
        player: me,
        skin: skin.current,
      },
      step: (ctx, w, cmd) => {
        if (!w.player) return;
        applyInput(
          w.player,
          // @ts-ignore
          w.characterRigidBody,
          w.controller,
          cmd as AvatarCommand,
          ctx.dt,
        );

        w.step(ctx.dt);

        w.player.grounded = w.controller.computedGrounded();
        if (w.player.grounded && w.player.vy < 0) {
          w.player.jumping = false;
          w.player.vy = -0.001;
        }
        w.skin.rotation.y = w.player.heading;
      },
      adopt: (w) => {
        // Something wrong about how we adopt/reseed jump data
        if (!me || !w.player) return;
        w.characterRigidBody.setTranslation(
          { x: w.player.x, y: w.player.y, z: w.player.z },
          true,
        );
        w.characterRigidBody
          .collider(0)
          .setTranslation({ x: w.player.x, y: w.player.y, z: w.player.z });
      },
      pose: (w) => {
        const t = w.characterRigidBody.translation();
        return {
          'player.x': t.x,
          'player.y': t.y,
          'player.z': t.z,
          'player.heading:': w.skin.rotation.y,
        };
      },
    });

    return () => {
      predict.dispose();
    };
  }, [predict]);

  // Read and send Inputs
  useFrame((state) => {
    const { forward, backward, left, right, jump, sprint } =
      getKeyboardControls();
    if (jump) jumpBuffer.press();
    const camRot = state.camera.rotation;

    setAvatarControls({
      forward,
      backward,
      left,
      right,
      jump,
      sprint,
      camTheta: camRot.x,
      camPhi: camRot.y,
      camGamma: camRot.z,
    });
    drive();
  }, -1);
  console.log('Re-render');
  return (
    <>
      <group ref={groupRef}>
        <RigidBody
          {...props}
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
          <PerspectiveCamera
            makeDefault
            fov={NORMAL_FOV}
            position-y={1.6}
            position-z={4}
          ></PerspectiveCamera>
          <meshBasicMaterial color={'red'} />
          <CapsuleCollider ref={characterColliderRef} args={[1, 0.5]} />
        </RigidBody>
      </group>
    </>
  );
}
