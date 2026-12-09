import { useFrame, useThree } from '@react-three/fiber';
import type { ThreeElements } from '@react-three/fiber';
import type { RapierCollider, RapierRigidBody } from '@react-three/rapier';
import { CapsuleCollider, RigidBody, useRapier } from '@react-three/rapier';
import { useEffect, useMemo, useRef } from 'react';
import type { RefObject } from 'react';
import {
  Capsule,
  PerspectiveCamera,
  useKeyboardControls,
} from '@react-three/drei';
import { Leva, useControls as useLevaControls } from 'leva';
import type { Group, Mesh, BufferGeometry, Material, Camera } from 'three';
import {
  MathUtils,
  Vector3,
  PerspectiveCamera as ThreePerspectiveCamera,
  Float32BufferAttribute,
  Quaternion,
} from 'three';
import { DEG2RAD } from 'three/src/math/MathUtils.js';
import type { Line2 } from 'three-stdlib';
import {
  useInput,
  usePredict,
  usePredictLoop,
  useReconciler,
  useRoom,
} from '#/routes/sandbox';
import { applyInput } from '../../server/src/shared/sim';
import type { AvatarCommand } from '../../server/src/shared/sim';
import { avatarControls, setAvatarControls } from '#/avatarControls';

const inputDir = new Vector3();
const frontVector = new Vector3();
const sideVector = new Vector3();
const characterLinvel = new Vector3();
const characterTranslation = new Vector3();

const NORMAL_FOV = 80;
const SPRINT_FOV = 105;
const Forward = new Vector3(0, 0, -1);

export interface KinematicCharacterController {
  characterRigidBody: RefObject<RapierRigidBody>;
  characterColliderRef: RefObject<RapierCollider>;
  groupRef: RefObject<Group | null>;
  skin?: RefObject<Mesh<BufferGeometry, Material> | null>;
}

export function useCharacterController({
  characterRigidBody,
  characterColliderRef,
  groupRef,
  skin,
}: KinematicCharacterController) {
  const rapier = useRapier();

  const camera = useThree((state) => state.camera);

  const controller = useRef<
    ReturnType<typeof rapier.world.createCharacterController>
  >(null!);

  const [, getKeyboardControls] = useKeyboardControls();

  const {
    applyImpulsesToDynamicBodies,
    snapToGroundDistance: snapDist,
    characterShapeOffset: offset,
    autoStepMaxHeight: maxStepHeight,
    autoStepMinWidth: minStepWidth,
    maxSlopeClimb,
    minSlopeSlide,
    autoStepIncludeDynamicBodies: includeDynamic,
    accelerationTimeAirborne,
    accelerationTimeGrounded,
    timeToJumpApex,
    maxJumpHeight,
    minJumpHeight,
    velocityXZSmoothing,
    XZMinVel,
  } = useLevaControls('controller', {
    applyImpulsesToDynamicBodies: true,
    snapToGroundDistance: 0.5,
    characterShapeOffset: 0.5,
    autoStepMaxHeight: 0.5,
    autoStepMinWidth: 0.2,
    maxSlopeClimb: 45,
    minSlopeSlide: 15,
    autoStepIncludeDynamicBodies: true,
    accelerationTimeAirborne: 0.2,
    accelerationTimeGrounded: 0.025,
    timeToJumpApex: 1,
    maxJumpHeight: 4,
    minJumpHeight: 1,
    velocityXZSmoothing: 0.2,
    XZMinVel: 0.0001,
  });

  const jumpG = useMemo(
    () => -(2 * maxJumpHeight) / Math.pow(timeToJumpApex, 2),
    [maxJumpHeight, timeToJumpApex],
  );

  const maxJumpVelocity = useMemo(
    () => Math.abs(jumpG) * timeToJumpApex,
    [jumpG, timeToJumpApex],
  );

  const minJumpVelocity = useMemo(
    () => Math.sqrt(2 * Math.abs(jumpG) * minJumpHeight),
    [jumpG, minJumpHeight],
  );

  const horzVel = useRef({ x: 0, z: 0 });
  const jumpVel = useRef(0);
  const holdingJump = useRef(false);
  const jumpTime = useRef(0);
  const jumping = useRef(false);
  const skinForward = new Vector3(0, 0, 1);

  // Prep character controller
  useEffect(() => {
    const { world } = rapier;
    controller.current = world.createCharacterController(offset);
    controller.current.enableAutostep(
      maxStepHeight,
      minStepWidth,
      includeDynamic,
    );
    controller.current.enableSnapToGround(snapDist);
    controller.current.setApplyImpulsesToDynamicBodies(
      applyImpulsesToDynamicBodies,
    );

    controller.current.setSlideEnabled(true);

    controller.current.setMaxSlopeClimbAngle(DEG2RAD * maxSlopeClimb);
    controller.current.setMinSlopeSlideAngle(DEG2RAD * minSlopeSlide);

    return () => {
      world.removeCharacterController(controller.current);
      controller.current = null!;
    };
  }, [
    offset,
    maxStepHeight,
    minStepWidth,
    maxSlopeClimb,
    minSlopeSlide,
    includeDynamic,
    snapDist,
    applyImpulsesToDynamicBodies,
  ]);

  // Character Movement simulation
  useFrame((state, delta) => {
    if (
      !characterRigidBody.current ||
      !controller.current ||
      !characterColliderRef.current
    )
      return;

    if (!skin?.current) return;

    const { forward, backward, left, right, jump, sprint } =
      getKeyboardControls();

    const translation = characterRigidBody.current.translation();

    const collider = characterColliderRef.current;

    // Speed Calculations
    const speed = (1.0 - Math.pow(0.0001, delta)) * (sprint ? 1.5 : 1);

    characterLinvel.copy(characterRigidBody.current.linvel());

    const currentSpeed = characterLinvel.length();
    const grounded = controller.current.computedGrounded();

    const smoothing =
      velocityXZSmoothing *
      (grounded ? accelerationTimeGrounded : accelerationTimeAirborne);

    const smoothFactor = 1 - Math.pow(smoothing, delta);

    // x and z movement
    frontVector.set(0, 0, Number(backward) - Number(forward));
    sideVector.set(Number(left) - Number(right), 0, 0);

    inputDir
      .subVectors(frontVector, sideVector)
      .normalize()
      .multiplyScalar(speed)
      .applyEuler(camera.rotation)
      .setY(0);

    // Player skin rotation
    if (inputDir.lengthSq() > 0.01) {
      skinForward.copy(Forward).applyQuaternion(skin.current.quaternion);
      const angle = Math.atan2(inputDir.x, inputDir.z);
      const q = new Quaternion().setFromAxisAngle(skin.current.up, angle);
      skin.current.quaternion.slerp(q, 0.15);
    }

    horzVel.current = {
      x: MathUtils.lerp(horzVel.current.x, inputDir.x, smoothFactor),
      z: MathUtils.lerp(horzVel.current.z, inputDir.z, smoothFactor),
    };

    // jumping and gravity
    if (jump && grounded) {
      jumping.current = true;
      holdingJump.current = true;
      jumpTime.current = state.clock.elapsedTime;
      jumpVel.current = maxJumpVelocity;
    }

    if (!jump && grounded) {
      jumping.current = false;
    }

    // Canceled Jumps get reduced speed
    // Based on minJumpHeight
    if (jumping.current && holdingJump.current && !jump) {
      if (jumpVel.current > minJumpVelocity) {
        jumpVel.current = minJumpVelocity;
      }
    }

    if (!jump && grounded) {
      jumpVel.current = -0.001; // SnapToGround requires a slight downward component
    } else {
      jumpVel.current += jumpG * smoothFactor;
    }

    holdingJump.current = jump;

    // TODO: ceiling logic

    // compute movement direction
    const horzDir = {
      x: horzVel.current.x,
      y: jumpVel.current * smoothFactor,
      z: horzVel.current.z,
    };

    if (Math.abs(horzDir.z) < XZMinVel) {
      horzDir.z = 0;
    }

    // compute collider movement and update rigid body
    controller.current.computeColliderMovement(collider, horzDir);

    const newPos = characterTranslation.copy(translation);
    const movement = controller.current.computedMovement();

    newPos.x += movement.x;
    newPos.y += movement.y;
    newPos.z += movement.z;
    characterRigidBody.current.setNextKinematicTranslation(newPos);
    if (camera instanceof ThreePerspectiveCamera) {
      camera.fov = MathUtils.lerp(
        camera.fov,
        sprint && currentSpeed > 0.1 ? SPRINT_FOV : NORMAL_FOV,
        10 * delta,
      );
      camera.updateProjectionMatrix();
    }
  });

  return controller;
}

export function Player(props: ThreeElements['group']) {
  const characterRigidBody = useRef<RapierRigidBody>(null!);
  const characterColliderRef = useRef<RapierCollider>(null!);
  const groupRef = useRef<Group>(null);
  const skin = useRef<Mesh<BufferGeometry, Material>>(null);
  const line = useRef<Line2>(null);
  const [, getKeyboardControls] = useKeyboardControls();

  const controller = useCharacterController({
    characterRigidBody,
    characterColliderRef,
    groupRef,
    skin,
  });

  const { world } = useRapier();

  const predict = usePredict();
  const input = useInput();

  const parabola = Array.from(new Array(16), () => new Vector3());
  const vecHelper = new Vector3();
  useFrame((state) => {
    if (!predict) return;
    if (!input) return;
    if (!controller.current) return;
    if (!skin.current) return;

    predict.sim({
      input,
      world: {
        world,
        characterRigidBody,
        controller: controller.current,
        skin: skin.current,
      },
      step: (ctx, w, cmd) => {
        applyInput(
          w.characterRigidBody.current,
          controller.current,
          skin.current!,
          cmd as AvatarCommand,
          ctx.dt,
        );
        w.world.step();
      },
      adopt: (w) => {
        w.characterRigidBody.current.setTranslation({ x: 0, y: 0, z: 0 }, true);
      },
      pose: (w) => {
        const t = w.characterRigidBody.current.translation();
        return { x: t.x, y: t.y, z: t.z };
      },
    });

    const timeSegment = 1 / 15;
    for (let i = 0; i < 16; i++) {
      const t = i * timeSegment;
      parabolicCurve(
        state.camera.position,
        new Vector3(0, 0, -1),
        t,
        vecHelper,
      );
      parabola[i].copy(vecHelper);
    }
    if (!line.current) return;
    // line.current.geometry.dispose();
    line.current.geometry.setAttribute(
      'position',
      new Float32BufferAttribute(new Array<number>().fill(0), 3),
    );
    line.current.geometry.setFromPoints(parabola);
  });

  // Read and send Inputs
  const drive = (cam: Camera) =>
    usePredictLoop(
      (steps) => {
        if (!input) return;
        for (let i = 0; i < steps; i++) {
          input.data.forward = avatarControls.forward;
          input.data.backward = avatarControls.backward;
          input.data.left = avatarControls.left;
          input.data.right = avatarControls.right;
          input.data.sprint = avatarControls.sprint;
          input.data.jump = avatarControls.jump;
          input.data.camHeading = cam.rotation.y;
          input.data.skinHeading = 0;
          input.send();
        }
      },
      { external: true },
    );
  useFrame((state) => {
    const { forward, backward, left, right, jump, sprint } =
      getKeyboardControls();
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
    drive(state.camera);
  }, -1);
  return (
    <>
      <Leva hidden></Leva>
      <group ref={groupRef}>
        <RigidBody
          {...props}
          ref={characterRigidBody}
          colliders={false}
          mass={1}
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
          >
            {/* <Teleporter rigidBody={characterRigidBody} teleportTo={() => {}} /> */}
          </PerspectiveCamera>
          <meshBasicMaterial color={'red'} />
          <CapsuleCollider ref={characterColliderRef} args={[1, 0.5]} />
        </RigidBody>
      </group>
      {/* <mesh ref={navResult}>
        <sphereGeometry args={[1]} />
        <meshBasicMaterial color={'blue'} />
      </mesh>
      <mesh ref={navTest}>
        <sphereGeometry args={[1]} />
        <meshBasicMaterial color={'blue'} />
      </mesh> */}
    </>
  );
}

function parabolicCurve(p0: Vector3, v0: Vector3, t: number, out: Vector3) {
  out.x = p0.x + v0.x * t;
  out.y = p0.y + v0.y * t - 4.9 * t * t;
  out.z = p0.z + v0.z * t;
  return out;
}
