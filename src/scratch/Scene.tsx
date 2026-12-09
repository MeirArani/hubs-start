import { useRapier, RigidBody } from '@react-three/rapier';
import type {
  RapierRigidBody,
  RapierCollider,
  ColliderProps,
} from '@react-three/rapier';
import { useRef, useEffect } from 'react';
import type { Group, BufferGeometry, Material } from 'three';
import { Matrix4, Vector3, Quaternion, Mesh, Euler } from 'three';
import { mergeVertices } from 'three-stdlib';

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ColliderDesc } from '@dimforge/rapier3d-compat';
import { useLoader } from '@react-three/fiber';
import {
  useAttachAll,
  useInput,
  usePredict,
  useRoom,
  useSessionEntity,
} from '#/core/colyseus';
import { useCharacterController } from '#/hooks/useCharacterController';
import { applyInput } from '../../server/src/shared/sim';
import type { AvatarCommand } from '../../server/src/shared/sim';
import AvatarManager from './AvatarManager';
import { useSelector } from '@tanstack/react-store';
import { store } from '#/store/store';
import { PointerLockControls } from '@react-three/drei';

const mat = new Matrix4();
const pos = new Vector3();
const rot = new Quaternion();
const scale = new Vector3();
export default function Scene({ src }: { src: string }) {
  const { world, step } = useRapier();
  const rb = useRef<RapierRigidBody>(null);

  const { room } = useRoom();
  useAttachAll('players', {
    mode: 'lerp',
    fields: ['x', 'y', 'z', 'vx', 'vy', 'vz'],
  });

  useAttachAll('players', {
    mode: 'extrapolate',
    // maxExtrapolate: 150,
    fields: ['heading'],
    angle: true,
  });

  useEffect(() => {
    void import('@colyseus/sdk/debug');
  });

  const me = useSessionEntity('players');

  const predict = usePredict();

  const gltf = useLoader(GLTFLoader, src);

  const simRef = useRef<any>(null);
  const characterRigidBody = useRef<RapierRigidBody>(null!);
  const characterColliderRef = useRef<RapierCollider>(null!);
  const groupRef = useRef<Group>(null);
  const skin = useRef<Mesh<BufferGeometry, Material>>(null);
  const controller = useCharacterController({
    characterRigidBody,
    characterColliderRef,
    groupRef,
    skin,
  });
  const input = useInput();

  gltf.scene.position.setY(-10);
  gltf.scene.updateMatrixWorld(true);
  const invertedParentMatrixWorld = gltf.scene.matrixWorld.clone().invert();
  const childColliderProps: Array<ColliderProps> = [];

  useEffect(() => {
    if (!rb.current) return;
    gltf.scene.traverseVisible((obj) => {
      if (!(obj instanceof Mesh)) return;

      const worldScale = obj.getWorldScale(scale);
      obj.updateMatrixWorld(true);
      mat
        .copy(obj.matrixWorld)
        .premultiply(invertedParentMatrixWorld)
        .decompose(pos, rot, scale);

      const rotationEuler = new Euler().setFromQuaternion(rot, 'XYZ');

      const clonedGeo = obj.geometry.index
        ? obj.geometry.clone()
        : mergeVertices(obj.geometry);

      const data = {
        args: [
          clonedGeo.attributes.position.array as Float32Array,
          clonedGeo.index?.array as Uint32Array,
        ],
        offset: new Vector3(0, -10, 0),
      };

      const props: ColliderProps = {
        args: data.args,
        shape: 'trimesh',
        rotation: [rotationEuler.x, rotationEuler.y, rotationEuler.z],
        position: [
          pos.x + data.offset.x * worldScale.x,
          pos.y + data.offset.y * worldScale.y,
          pos.z + data.offset.z * worldScale.z,
        ],
        scale: [worldScale.x, worldScale.y, worldScale.z],
        collisionGroups: 0x0000ffff,
      };

      childColliderProps.push(props);
    });

    childColliderProps.forEach((props) => {
      const scaledArgs = scaleArgs(props.args, scale);
      if (!rb.current) return;
      if (!rb.current.isValid()) return;

      // @ts-ignore rapier getting mad
      const desc = ColliderDesc['trimesh'](...scaledArgs);
      const collider = world.createCollider(desc, rb.current);
      collider.setTranslationWrtParent({ x: 0, y: -10, z: 0 });
      collider.setRotationWrtParent(rot);
    });
  });

  // Prepare Physics Networking
  useEffect(() => {
    console.log('Trying sim!');
    if (!predict) return;
    if (!input) return;
    // oxlint-disable-next-line typescript/no-unnecessary-condition
    if (!controller.current) return;
    if (!skin.current) return;
    // oxlint-disable-next-line typescript/no-unnecessary-condition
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
          // @ts-ignore and these too
          w.player,
          // @ts-ignore need to fix these issues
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
        w.skin.updateMatrixWorld(true);
      },
      adopt: (w) => {
        // Something wrong about how we adopt/reseed jump data
        if (!w.player) return;
        w.characterRigidBody.setTranslation(
          { x: w.player.x, y: w.player.y, z: w.player.z },
          true,
        );
        w.characterRigidBody
          .collider(0)
          .setTranslation({ x: w.player.x, y: w.player.y, z: w.player.z });
        w.skin.rotation.y = w.player.heading;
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
      console.log('Disposing predict!');
      // predict.dispose();
      simRef.current = null;
    };
  }, [input, predict]);

  return (
    <>
      <RigidBody
        colliders={false}
        type="fixed"
        ref={rb}
        collisionGroups={0x0000ffff}
      >
        {<primitive object={gltf.scene} />}
      </RigidBody>
      <AvatarManager
        input={input}
        skin={skin}
        group={groupRef}
        collider={characterColliderRef}
        rb={characterRigidBody}
      />
    </>
  );
}

function scaleArgs(
  args: Array<number | ArrayLike<number> | { x: number; y: number; z: number }>,
  newScale: Vector3,
) {
  const newArgs = args.slice();

  newArgs[0] = scaleVertices(newArgs[0] as ArrayLike<number>, newScale);
  return newArgs;
}

function scaleVertices(vertices: ArrayLike<number>, newScale: Vector3) {
  const scaledVerts = Array.from(vertices);

  for (let i = 0; i < vertices.length / 3; i++) {
    scaledVerts[i * 3] *= newScale.x;
    scaledVerts[i * 3 + 1] *= newScale.y;
    scaledVerts[i * 3 + 2] *= newScale.z;
  }

  return scaledVerts;
}
