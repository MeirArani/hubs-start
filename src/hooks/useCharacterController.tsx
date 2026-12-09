import { useKeyboardControls } from '@react-three/drei';
import { useThree, useFrame } from '@react-three/fiber';
import type { RapierRigidBody, RapierCollider } from '@react-three/rapier';
import { useRapier } from '@react-three/rapier';
import { useRef, useMemo, useEffect } from 'react';
import type { RefObject } from 'react';
import type { Group, Mesh, BufferGeometry, Material } from 'three';
import {
  Vector3,
  PerspectiveCamera as ThreePerspectiveCamera,
  Quaternion,
  MathUtils,
} from 'three';
import { DEG2RAD } from 'three/src/math/MathUtils.js';
import { useControls as useLevaControls } from 'leva';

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

  // const [, getKeyboardControls] = useKeyboardControls();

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
  //   useFrame((state, delta) => {
  //     if (
  //       !characterRigidBody.current ||
  //       !controller.current ||
  //       !characterColliderRef.current
  //     )
  //       return;

  //     if (!skin?.current) return;

  //     const { forward, backward, left, right, jump, sprint } =
  //       getKeyboardControls();

  //     const translation = characterRigidBody.current.translation();

  //     const collider = characterColliderRef.current;

  //     // Speed Calculations
  //     const speed = (1.0 - Math.pow(0.0001, delta)) * (sprint ? 1.5 : 1);

  //     characterLinvel.copy(characterRigidBody.current.linvel());

  //     const currentSpeed = characterLinvel.length();
  //     const grounded = controller.current.computedGrounded();

  //     const smoothing =
  //       velocityXZSmoothing *
  //       (grounded ? accelerationTimeGrounded : accelerationTimeAirborne);

  //     const smoothFactor = 1 - Math.pow(smoothing, delta);

  //     // x and z movement
  //     frontVector.set(0, 0, Number(backward) - Number(forward));
  //     sideVector.set(Number(left) - Number(right), 0, 0);

  //     inputDir
  //       .subVectors(frontVector, sideVector)
  //       .normalize()
  //       .multiplyScalar(speed)
  //       .applyEuler(camera.rotation)
  //       .setY(0);

  //     // Player skin rotation
  //     if (inputDir.lengthSq() > 0.01) {
  //       skinForward.copy(Forward).applyQuaternion(skin.current.quaternion);
  //       const angle = Math.atan2(inputDir.x, inputDir.z);
  //       const q = new Quaternion().setFromAxisAngle(skin.current.up, angle);
  //       skin.current.quaternion.slerp(q, 0.15);
  //     }

  //     horzVel.current = {
  //       x: MathUtils.lerp(horzVel.current.x, inputDir.x, smoothFactor),
  //       z: MathUtils.lerp(horzVel.current.z, inputDir.z, smoothFactor),
  //     };

  //     // jumping and gravity
  //     if (jump && grounded) {
  //       jumping.current = true;
  //       holdingJump.current = true;
  //       jumpTime.current = state.clock.elapsedTime;
  //       jumpVel.current = maxJumpVelocity;
  //     }

  //     if (!jump && grounded) {
  //       jumping.current = false;
  //     }

  //     // Canceled Jumps get reduced speed
  //     // Based on minJumpHeight
  //     if (jumping.current && holdingJump.current && !jump) {
  //       if (jumpVel.current > minJumpVelocity) {
  //         jumpVel.current = minJumpVelocity;
  //       }
  //     }

  //     if (!jump && grounded) {
  //       jumpVel.current = -0.001; // SnapToGround requires a slight downward component
  //     } else {
  //       jumpVel.current += jumpG * smoothFactor;
  //     }

  //     holdingJump.current = jump;

  //     // TODO: ceiling logic

  //     // compute movement direction
  //     const horzDir = {
  //       x: horzVel.current.x,
  //       y: jumpVel.current * smoothFactor,
  //       z: horzVel.current.z,
  //     };

  //     if (Math.abs(horzDir.z) < XZMinVel) {
  //       horzDir.z = 0;
  //     }

  //     // compute collider movement and update rigid body
  //     controller.current.computeColliderMovement(collider, horzDir);

  //     const newPos = characterTranslation.copy(translation);
  //     const movement = controller.current.computedMovement();

  //     newPos.x += movement.x;
  //     newPos.y += movement.y;
  //     newPos.z += movement.z;
  //     characterRigidBody.current.setNextKinematicTranslation(newPos);
  //     if (camera instanceof ThreePerspectiveCamera) {
  //       camera.fov = MathUtils.lerp(
  //         camera.fov,
  //         sprint && currentSpeed > 0.1 ? SPRINT_FOV : NORMAL_FOV,
  //         10 * delta,
  //       );
  //       camera.updateProjectionMatrix();
  //     }
  //   });

  return controller;
}
