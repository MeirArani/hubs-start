import {
  RigidBody,
  KinematicCharacterController,
  QueryFilterFlags,
} from '@dimforge/rapier3d-compat';
import {
  Euler,
  MathUtils,
  Mesh,
  Quaternion,
  Vector3,
  Vector4,
} from 'three/src/Three.js';

export interface AvatarCommand {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  jump: boolean;
}

export interface AvatarPose {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  heading: number;
  jumping: boolean;
  grounded: boolean;
}

const Forward = new Vector3(0, 0, -1);
const Up = new Vector3(0, 1, 0);

const AccelerationTimeAirborne = 0.2;
const AccelerationTimeGrounded = 0.025;
const TimeToJumpApex = 1;
const MaxJumpHeight = 4;
const MinJumpHeight = 1;
const VelocityXZSmoothing = 0.2;
const XZMinVel = 0.0001;

const jumpG = -(2 * MaxJumpHeight) / Math.pow(TimeToJumpApex, 2);
const maxJumpVel = Math.abs(jumpG) * TimeToJumpApex;
const MinJumpVel = Math.sqrt(2 * Math.abs(jumpG) * MinJumpHeight);
const heading = new Vector3(0, 0, 1);
const dv = new Vector3();
const front = new Vector3();
const side = new Vector3();
const inputDir = new Vector3();
const camRot = new Euler();
const headingQ = new Quaternion();
const desiredMovement = new Vector3();
const angleMath = new Vector4();
const MoveSpeed = 15;
export function applyInput(
  ap: AvatarPose,
  rb: RigidBody,
  kc: KinematicCharacterController,
  cmd: AvatarCommand,
  dt: number,
) {
  //   const speed = (1.0 - Math.pow(0.0001, dt)) * (cmd.sprint ? 1.5 : 1);
  const speed = 1.0 - Math.pow(0.0001, dt);
  const cc = rb.collider(0);

  const smoothing =
    VelocityXZSmoothing *
    (ap.grounded ? AccelerationTimeGrounded : AccelerationTimeAirborne);
  const smoothFactor = 1 - Math.pow(smoothing, dt);

  front.set(0, 0, Number(cmd.backward) - Number(cmd.forward));
  side.set(Number(cmd.left) - Number(cmd.right), 0, 0);

  // TODO: Fix Camera data
  //   camRot.set(0, cmd.camHeading, 0);
  inputDir
    .subVectors(front, side)
    .normalize()
    .multiplyScalar(MoveSpeed)
    .applyEuler(camRot)
    .setY(0);

  // Rotate skin on movement
  if (inputDir.lengthSq() > 0.01) {
    // Using vector to save on varaibles:
    // angleMath.x = raw rotation based on inputs
    // angleMath.y = complementary angle (going the other direction around the circle)
    // angleMath.z = Shortest angle path
    // angleMath.w = Lerp rotation based on best angle path
    angleMath.setX(Math.atan2(inputDir.x, inputDir.z));
    angleMath.setY(
      angleMath.x > 0 ? angleMath.x - Math.PI * 2 : angleMath.x + Math.PI * 2,
    );
    angleMath.setZ(
      Math.abs(angleMath.x - ap.heading) < Math.abs(angleMath.y - ap.heading)
        ? angleMath.x
        : angleMath.y,
    );
    angleMath.w = MathUtils.lerp(ap.heading || 0, angleMath.z, smoothFactor);
    ap.heading =
      angleMath.w > Math.PI
        ? angleMath.w - 2 * Math.PI
        : angleMath.w < -Math.PI
          ? angleMath.w + 2 * Math.PI
          : angleMath.w;
    ap.heading = ap.heading;
  }
  ap.vx = MathUtils.lerp(ap.vx, inputDir.x, smoothFactor);
  ap.vy += jumpG * smoothFactor;
  ap.vz = MathUtils.lerp(ap.vz, inputDir.z, smoothFactor);
  if (cmd.jump && ap.grounded) {
    ap.jumping = true;
    // ap.grounded = false;
    ap.vy = maxJumpVel;
  }

  //   if (!cmd.jump && ap.grounded) {
  //     ap.jumping = false;
  //   }

  // Canceled Jumps have reduced speed
  //   if (ap.jumping && ap.holdingJump && !cmd.jump) {
  //     if (ap.vy > MinJumpVel) {
  //       ap.vy = MinJumpVel;
  //     }
  //   }

  //   if (!cmd.jump && ap.grounded) {
  //     ap.vy = -0.001; // SnapToGround requires a slight downward component
  //   } else {
  //     ap.vy += jumpG * smoothFactor;
  //   }

  if (Math.abs(ap.vz) < XZMinVel) {
    ap.vz = 0;
  }

  desiredMovement.set(ap.vx * dt, ap.vy * dt, ap.vz * dt);
  rb.setTranslation({ x: ap.x, y: ap.y, z: ap.z }, true);
  // For some reason the colliders aren't always re-alligned before calculation.
  // Force update the collider here.
  cc.setTranslation({ x: ap.x, y: ap.y, z: ap.z });

  kc.computeColliderMovement(
    cc,
    desiredMovement,
    QueryFilterFlags.EXCLUDE_KINEMATIC,
  );
  const dx = kc.computedMovement();
  ap.x += dx.x;
  ap.y += dx.y;
  ap.z += dx.z;
  rb.setNextKinematicTranslation({ x: ap.x, y: ap.y, z: ap.z });
}

function round(value: number, precision: number = 5) {
  var multiplier = Math.pow(10, precision || 0);
  return Math.round(value * multiplier) / multiplier;
}
