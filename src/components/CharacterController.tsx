import { useFrame, useThree, type ThreeElements } from '@react-three/fiber';
import {
  CapsuleCollider,
  RapierCollider,
  RapierRigidBody,
  RigidBody,
  useRapier,
} from '@react-three/rapier';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useKeyboardControls } from '@react-three/drei';
import { useControls as useLevaControls } from 'leva';
import { MathUtils, Vector3, PerspectiveCamera, Group } from 'three';
import { Shield, Sword } from './models';

const direction = new Vector3();
const frontVector = new Vector3();
const sideVector = new Vector3();
const rotation = new Vector3();
const characterLinvel = new Vector3();
const characterTranslation = new Vector3();

const NORMAL_FOV = 90;
const SPRINT_FOV = 105;

export interface KinematicCharacterController {
  characterRigidBody: RefObject<RapierRigidBody>;
  characterColliderRef: RefObject<RapierCollider>;
  shieldHandRef: RefObject<Group | null>;
  swordHandRef: RefObject<Group | null>;
}

export function useKinematicCharacterController({
  characterRigidBody,
  characterColliderRef,
  shieldHandRef,
  swordHandRef,
}: KinematicCharacterController) {
  const rapier = useRapier();

  const camera = useThree((state) => state.camera);

  const characterController = useRef<
    ReturnType<typeof rapier.world.createCharacterController>
  >(null!);

  const [, getKeyboardControls] = useKeyboardControls();

  const {
    applyImpulsesToDynamicBodies,
    snapToGroundDistance,
    characterShapeOffset,
    autoStepMaxHeight,
    autoStepMinWidth,
    autoStepIncludeDynamicBodies,
    accelerationTimeAirborne,
    accelerationTimeGrounded,
    timeToJumpApex,
    maxJumpHeight,
    minJumpHeight,
    velocityXZSmoothing,
    velocityXZMin,
  } = useLevaControls('controller', {
    applyImpulsesToDynamicBodies: true,
    snapToGroundDistance: 0.1,
    characterShapeOffset: 0.1,
    autoStepMaxHeight: 0.7,
    autoStepMinWidth: 0.3,
    autoStepIncludeDynamicBodies: true,
    accelerationTimeAirborne: 0.2,
    accelerationTimeGrounded: 0.025,
    timeToJumpApex: 1,
    maxJumpHeight: 4,
    minJumpHeight: 1,
    velocityXZSmoothing: 0.2,
    velocityXZMin: 0.0001,
  });

  const jumpGravity = useMemo(
    () => -(2 * maxJumpHeight) / Math.pow(timeToJumpApex, 2),
    [maxJumpHeight, timeToJumpApex],
  );

  const maxJumpVelocity = useMemo(
    () => Math.abs(jumpGravity) * timeToJumpApex,
    [jumpGravity, timeToJumpApex],
  );

  const minJumpVelocity = useMemo(
    () => Math.sqrt(2 * Math.abs(jumpGravity) * minJumpHeight),
    [jumpGravity, minJumpHeight],
  );

  const horizontalVelocity = useRef({ x: 0, z: 0 });
  const jumpVelocity = useRef(0);
  const holdingJump = useRef(false);
  const jumpTime = useRef(0);
  const jumping = useRef(false);

  // Prep character controller
  useEffect(() => {
    const { world } = rapier;
    characterController.current =
      world.createCharacterController(characterShapeOffset);
    characterController.current.enableAutostep(
      autoStepMaxHeight,
      autoStepMinWidth,
      autoStepIncludeDynamicBodies,
    );
    characterController.current.enableSnapToGround(snapToGroundDistance);
    characterController.current.setApplyImpulsesToDynamicBodies(
      applyImpulsesToDynamicBodies,
    );

    return () => {
      world.removeCharacterController(characterController.current);
      characterController.current = null!;
    };
  }, [
    characterShapeOffset,
    autoStepMaxHeight,
    autoStepMinWidth,
    autoStepIncludeDynamicBodies,
    snapToGroundDistance,
    applyImpulsesToDynamicBodies,
  ]);

  // Character Movement simulation
  useFrame((state, delta) => {
    if (
      !characterRigidBody.current ||
      !characterController.current ||
      !characterColliderRef.current
    )
      return;

    const { forward, backward, left, right, jump, sprint } =
      getKeyboardControls();

    const characterCollider = characterColliderRef.current;

    // Speed Calculations
    const speed = (1.0 - Math.pow(0.0001, delta)) * (sprint ? 1.5 : 1);

    characterLinvel.copy(characterRigidBody.current.linvel() as Vector3);

    const currentSpeed = characterLinvel.length();
    const movingHorizontally =
      Math.abs(characterLinvel.x) > 0.1 || Math.abs(characterLinvel.z) > 0.1;
    const horizontalSpeed = Math.sqrt(
      characterLinvel.x * characterLinvel.x +
        characterLinvel.z * characterLinvel.z,
    );
    const grounded = characterController.current.computedGrounded();

    const smoothing =
      velocityXZSmoothing *
      (grounded ? accelerationTimeGrounded : accelerationTimeAirborne);

    const factor = 1 - Math.pow(smoothing, delta);

    // x and z movement
    frontVector.set(0, 0, Number(backward) - Number(forward));
    sideVector.set(Number(left) - Number(right), 0, 0);

    direction
      .subVectors(frontVector, sideVector)
      .normalize()
      .multiplyScalar(speed)
      .applyEuler(camera.rotation);

    horizontalVelocity.current = {
      x: MathUtils.lerp(horizontalVelocity.current.x, direction.x, factor),
      z: MathUtils.lerp(horizontalVelocity.current.z, direction.z, factor),
    };

    // jumping and gravity
    if (jump && grounded) {
      jumping.current = true;
      holdingJump.current = true;
      jumpTime.current = state.clock.elapsedTime;
      jumpVelocity.current = maxJumpVelocity;
    }

    if (!jump && grounded) {
      jumping.current = false;
    }

    // Canceled Jumps get reduced speed
    // Based on minJumpHeight
    if (jumping.current && holdingJump.current && !jump) {
      if (jumpVelocity.current > minJumpVelocity) {
        jumpVelocity.current = minJumpVelocity;
      }
    }

    if (!jump && grounded) {
      jumpVelocity.current = 0;
    } else {
      jumpVelocity.current += jumpGravity * factor;
    }

    holdingJump.current = jump;

    // TODO: handle hitting ceiling

    // compute movement direction
    const movementDirection = {
      x: horizontalVelocity.current.x,
      y: jumpVelocity.current * factor,
      z: horizontalVelocity.current.z,
    };

    if (Math.abs(movementDirection.z) < velocityXZMin) {
      movementDirection.z = 0;
    }

    // compute collider movement and update rigid body
    characterController.current.computeColliderMovement(
      characterCollider,
      movementDirection,
    );

    const translation = characterRigidBody.current.translation();
    const newPosition = characterTranslation.copy(translation as Vector3);
    const movement = characterController.current.computedMovement();
    newPosition.x += movement.x;
    newPosition.y += movement.y;
    newPosition.z += movement.z;
    characterRigidBody.current.setNextKinematicTranslation(newPosition);

    // update camera
    camera.position.set(translation.x, translation.y + 1.6, translation.z);
    if (camera instanceof PerspectiveCamera) {
      camera.fov = MathUtils.lerp(
        camera.fov,
        sprint && currentSpeed > 0.1 ? SPRINT_FOV : NORMAL_FOV,
        10 * delta,
      );
      camera.updateProjectionMatrix();
    }

    // update hands
    const handRotationSpeed = sprint ? 15 : 10;
    const handBobSpeed = sprint ? 15 : 10;
    const handBobHeight = 0.5;

    const bob = (group: Group | null, side: 'left' | 'right') => {
      if (!group) {
        return;
      }

      const rotationSpeed = MathUtils.clamp(currentSpeed / 10, 0, 1);

      const yRot =
        Math.sin(
          (currentSpeed > 0.1 ? 1 : 0) *
            state.clock.elapsedTime *
            handRotationSpeed,
        ) / 6;

      group.children[0].rotation.x = MathUtils.lerp(
        group.children[0].rotation.x,
        yRot * rotationSpeed * (side === 'left' ? -1 : 1),
        0.1,
      );

      group.rotation.copy(camera.rotation);

      group.position
        .copy(camera.position)
        .add(camera.getWorldDirection(rotation).multiplyScalar(1));

      const bobSpeedAdj = MathUtils.clamp(horizontalSpeed / 10, 0, 1);
      const yPos =
        (Math.sin(
          (movingHorizontally ? 1 : 0) * state.clock.elapsedTime * handBobSpeed,
        ) /
          6) *
        handBobHeight;

      group.position.y += yPos * (side === 'left' ? -1 : 1) * bobSpeedAdj;
    };

    bob(shieldHandRef.current, 'left');
    bob(swordHandRef.current, 'right');
  });
}

export function Player(props: ThreeElements['group']) {
  const characterRigidBody = useRef<RapierRigidBody>(null!);
  const characterColliderRef = useRef<RapierCollider>(null!);
  const shieldHandRef = useRef<Group>(null);
  const swordHandRef = useRef<Group>(null);

  useKinematicCharacterController({
    characterRigidBody,
    characterColliderRef,
    shieldHandRef,
    swordHandRef,
  });

  return (
    <group>
      <RigidBody
        {...props}
        ref={characterRigidBody}
        colliders={false}
        mass={1}
        type="kinematicPosition"
        enabledRotations={[false, false, false]}
      >
        <CapsuleCollider ref={characterColliderRef} args={[1, 0.5]} />
      </RigidBody>

      <group ref={shieldHandRef}>
        <Shield position={[-0.5, -0.35, 0.3]} rotation-y={Math.PI} />
      </group>
      <group
        ref={swordHandRef}
        onPointerMissed={() => {
          const sword = swordHandRef.current;
          if (sword) {
            sword.children[0].rotation.x = -1;
          }
        }}
      >
        <Sword position={[0.5, -0.4, 0.3]} rotation-y={-Math.PI / 4} />
      </group>
    </group>
  );
}
