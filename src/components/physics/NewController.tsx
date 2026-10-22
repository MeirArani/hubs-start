import useMouse from '#/input/MouseControls.client';
import {
  Cylinder,
  Octahedron,
  PerspectiveCamera,
  useKeyboardControls,
  Line,
} from '@react-three/drei';
import { useFrame, useThree, type ThreeElements } from '@react-three/fiber';
import {
  CapsuleCollider,
  quat,
  RapierCollider,
  RapierRigidBody,
  RigidBody,
  useRapier,
  vec3,
} from '@react-three/rapier';
import { createPolyMeshHelper } from 'navcat';
import { useEffect, useRef, type RefObject } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Euler,
  Group,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  Quaternion,
  Vector2,
  Vector3,
} from 'three';
import type { Line2 } from 'three-stdlib';
import { clamp, lerp } from 'three/src/math/MathUtils.js';
import { cameraPosition } from 'three/src/nodes/TSL.js';
import { number } from 'zod';

export interface NewCharacterControllerProps {
  radius?: number;
  height?: number;
  glide?: number;
}

const speed = 12;

// Camera
const cameraMove = new Vector2();

const frontVec = new Vector3();
const sideVec = new Vector3();
const inputDir = new Vector3();
const movementDir = new Vector3();
const lastTranslation = new Vector3();

export default function NewCharacterController({
  radius = 0.3,
  height = 1.8,
  glide = 0.4,
  ...rest
}: NewCharacterControllerProps & ThreeElements['group']) {
  const root = useRef<Group>(null);
  const camPivot = useRef<Group>(null);
  const skin = useRef<Group>(null);
  const rb = useRef<RapierRigidBody>(null);
  const capsule = useRef<RapierCollider>(null);
  const { rapier, world } = useRapier();
  const groundRay = new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  const hitPoint = new Vector3();
  const isOnGround = useRef(false);

  const camSpeedX = 50;
  const camSpeedY = 50;

  // Debug
  const debug = useRef<Group>(null);
  const groundCastLine = useRef<Line2>(null);
  const hitBall = useRef<Mesh<OctahedronGeometry, MeshBasicMaterial>>(null);

  // 0 - Prepare Capsule
  const capsuleHeight = height - glide;
  const segment = capsuleHeight - radius * 2;
  const snapH = segment / 2 + radius + glide;
  const maxH = segment / 2 + glide * 2;

  const [_, getKeyboardControls] = useKeyboardControls();

  const mouse = useMouse();

  useFrame((state, delta) => {
    if (!rb.current) return;
    if (!capsule.current) return;
    if (!root.current) return;
    if (!groundCastLine.current) return;
    if (!camPivot.current) return;

    ///
    // 0 - Camera
    ///
    cameraMove.set(mouse.movementX, mouse.movementY);
    mouse.movementX = mouse.movementY = 0;
    cameraMove.normalize().multiplyScalar(delta);
    cameraMove.multiply({ x: camSpeedX, y: camSpeedY });
    // cameraMove.setY(cameraMove.y * camSpeedY * delta);

    camPivot.current.rotation.order = 'YXZ';
    const rotX = lerp(
      camPivot.current.rotation.x,
      camPivot.current.rotation.x - cameraMove.y,
      0.1,
    );
    const rotY = lerp(
      camPivot.current.rotation.y,
      camPivot.current.rotation.y - cameraMove.x,
      0.1,
    );

    camPivot.current.rotation.x = clamp(rotX, -Math.PI / 2, Math.PI / 2);
    camPivot.current.rotation.y = rotY;
    // camPivot.current.rotation.y += -cameraMove.y;

    // mouse.movementX = 0;
    // mouse.movementY = 0;
    ///
    // 1 - Calculate XZ Movement
    ///

    // Read Inputs
    const { forward, backward, left, right, jump, sprint } =
      getKeyboardControls();

    // Find XZ Movement basis
    frontVec.set(0, 0, Number(backward) - Number(forward));
    sideVec.set(Number(left) - Number(right), 0, 0);

    // Rotate Movement by current orientation
    inputDir
      .subVectors(frontVec, sideVec)
      .normalize()
      .applyEuler(camPivot.current.rotation);

    // Scale by speed
    movementDir.copy(inputDir).multiplyScalar(speed * delta);

    ///
    // 2 - Cast Ground Checks
    ///

    // Run ground cast
    const pos = rb.current.translation();
    groundRay.origin = pos;

    const hit = world.castRay(
      groundRay,
      10,
      false,
      rapier.QueryFilterFlags.EXCLUDE_KINEMATIC,
    );
    if (hit) {
      hitPoint.copy(groundRay.pointAt(hit.timeOfImpact));
    }
    const lineEnd = groundCastLine.current.geometry.getAttribute(
      'instanceEnd',
    ) as BufferAttribute;
    const hitLocal = new Vector3().subVectors(hitPoint, pos);
    lineEnd.setXYZ(0, hitLocal.x, hitLocal.y, hitLocal.z);
    lineEnd.needsUpdate = true;
    hitBall.current?.position.copy(hitLocal);
    console.log(groundCastLine.current.parent?.position);
    groundCastLine.current.updateMatrixWorld(true);

    ///
    // 3 - Apply Gravity + Snap
    ///
    const linvel = rb.current.linvel();
    if (hit) {
      const snapY = hitPoint.y + snapH;
      const dist = pos.y - hitPoint.y;
      if (dist > maxH) {
        // If fallable, apply gravity
        movementDir.setY(-9.8 * delta);
        isOnGround.current = false;
      } else if (isOnGround.current) {
        movementDir.setY(0);
        isOnGround.current = true;
        const dy = snapY - pos.y;
        if (Math.abs(dy) <= glide) {
          movementDir.setY(dy * Math.min(1, 10 * delta));
        } else {
          movementDir.setY(snapY);
        }
      }
      // Else if currently falling
      else if (linvel.y <= 0) {
        if (isOnGround.current) {
          //SnapToGround()
        } else {
          // Predict fall, snap if needed
          const nextFall = pos.y + linvel.y * delta;
          if (nextFall <= snapY) {
            movementDir.setY(0);
            isOnGround.current = true;
            const dy = snapY - pos.y;
            if (Math.abs(dy) <= glide) {
              movementDir.setY(dy * Math.min(1, 10 * delta));
            } else {
              movementDir.setY(snapY);
            }
          } else {
            movementDir.setY(-9.8 * delta);
            isOnGround.current = false;
          }
        }
      } else {
        // Jumping up
        movementDir.setY(-9.8 * delta);
        isOnGround.current = false;
      }
    } else {
      // No ground Point, still need to fall
      movementDir.setY(-9.8 * delta);
      isOnGround.current = false;
    }

    ///
    // 4 - Set apply kinematic translation and rotation
    ///
    rb.current.setNextKinematicTranslation(movementDir.add(pos));
    // root.current.position.copy(pos);
    // const q = new Quaternion().setFromUnitVectors(lastDir, inputDir);
    // rb.current.setNextKinematicRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
    // lastDir.copy(inputDir);
  });

  return (
    <group ref={root} {...rest} position-y={0}>
      <RigidBody
        type="kinematicPosition"
        colliders={false}
        ref={rb}
        enabledRotations={[false, true, false]}
      >
        <CapsuleCollider
          args={[segment / 2, radius]}
          ref={capsule}
          position-y={glide}
        ></CapsuleCollider>
        <group ref={camPivot}>
          <PerspectiveCamera makeDefault position-y={0} position-z={5} />
        </group>
        <group ref={skin}></group>
        <group ref={debug}>
          <Line
            ref={groundCastLine}
            points={[
              [0, 0, 0],
              [0, -1, 0],
            ]}
            lineWidth={5}
            side={DoubleSide}
          />
          <Octahedron args={[0.075, 2]} ref={hitBall} position-y={-1}>
            <meshBasicMaterial color={'green'} />
          </Octahedron>
        </group>
      </RigidBody>
    </group>
  );
}

const HitColor = new Color('green');
const MissColor = new Color('red');

interface GroundRayProps {
  ref?: RefObject<typeof GroundRay | null>;
}

function GroundRay({
  ref,
  ...rest
}: GroundRayProps & Omit<ThreeElements['group'], 'ref'>) {
  const castRoot = useRef<Group>(null);
  const hitBall = useRef<Mesh<OctahedronGeometry, MeshBasicMaterial>>(null);
  const cylinder = useRef<Mesh<BufferGeometry, MeshBasicMaterial>>(null);
  const groundLine = useRef<Line2>(null);
  const { rapier, world } = useRapier();
  const ray = new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -50, z: 0 });
  const maxToi = 1;
  const worldPos = new Vector3();
  const groundProbeRadius = 0.25;
  const groundProbeHalfHeight = 0.75;

  const lastHitPoint = new Vector3();
  const hitPoint = new Vector3();
  useFrame((state, delta) => {
    if (!castRoot.current) return;
    if (!hitBall.current) return;
    if (!cylinder.current) return;
    if (!groundLine.current) return;
    let hit = world.castRay(
      ray,
      maxToi,
      false,
      rapier.QueryFilterFlags.EXCLUDE_KINEMATIC,
    );
    castRoot.current.getWorldPosition(worldPos);
    ray.origin = worldPos;
    if (!hit) {
      !lastHitPoint.equals(new Vector3(0, 0, 0)) && console.log('no hit');
      lastHitPoint.set(0, 0, 0);
      cylinder.current.material.color = MissColor;
      return;
    }
    hitPoint.copy(vec3(ray.pointAt(hit.timeOfImpact)));
    if (lastHitPoint.distanceToSquared(hitPoint) < 0.001) {
      return;
    }

    const lineEnd = groundLine.current.geometry.getAttribute(
      'instanceEnd',
    ) as BufferAttribute;
    lineEnd.setXYZ(0, hitPoint.x, hitPoint.y, hitPoint.z);
    lineEnd.needsUpdate = true;

    lastHitPoint.copy(hitPoint);
    castRoot.current.worldToLocal(hitPoint);
    console.log(`local: ${hitPoint.y}\n`);
    hitBall.current.position.copy(hitPoint);
    hitBall.current.position.y += hitBall.current.geometry.parameters['radius'];

    cylinder.current.material.color = HitColor;
  });

  return (
    <group {...rest} ref={castRoot}>
      <Cylinder
        ref={cylinder}
        args={[
          groundProbeRadius,
          groundProbeRadius,
          groundProbeHalfHeight * 2,
          8,
        ]}
      >
        <meshBasicMaterial color={'yellow'} wireframe />
      </Cylinder>
      <Line
        ref={groundLine}
        points={[
          [0, groundProbeHalfHeight - groundProbeRadius * 2, 0],
          [0, -1, 0],
        ]}
        lineWidth={3}
      ></Line>
      <Octahedron args={[0.075, 2]} ref={hitBall}>
        <meshBasicMaterial color={'green'} />
      </Octahedron>
    </group>
  );
}
