import {
  useRapier,
  type ColliderProps,
  RapierRigidBody,
  RigidBody,
} from '@react-three/rapier';
import { useRef, useEffect } from 'react';
import { Matrix4, Vector3, Quaternion, Mesh, Euler } from 'three';
import { mergeVertices } from 'three-stdlib';

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ColliderDesc } from '@dimforge/rapier3d-compat';
import { useLoader } from '@react-three/fiber';
import { KeyboardControls } from '@react-three/drei';
import { Avatar } from './Avatar';
import RemoteAvatars from './RemoteAvatars';

export default function Scene({ src }: { src: string }) {
  const mat = new Matrix4();
  const pos = new Vector3();
  const rot = new Quaternion();
  const scale = new Vector3();
  const { world } = useRapier();
  const rb = useRef<RapierRigidBody>(null);

  const gltf = useLoader(GLTFLoader, src);
  gltf.scene.position.setY(-10);
  gltf.scene.updateMatrixWorld(true);

  const invertedParentMatrixWorld = gltf.scene.matrixWorld.clone().invert();
  const childColliderProps: ColliderProps[] = [];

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
      };

      childColliderProps.push(props);
    });

    childColliderProps.forEach((props) => {
      const scaledArgs = scaleArgs(props.args, scale);
      if (!rb.current) return;
      if (!rb.current.isValid()) return;

      // @ts-ignore
      const desc = ColliderDesc['trimesh'](...scaledArgs);
      const collider = world.createCollider(desc, rb.current);
      collider.setTranslationWrtParent({ x: 0, y: -10, z: 0 });
      collider.setRotationWrtParent(rot);
    });
  });

  return (
    <>
      <RigidBody colliders={false} type="fixed" ref={rb}>
        {<primitive object={gltf.scene} />}
      </RigidBody>
      <KeyboardControls
        map={[
          { name: 'forward', keys: ['ArrowUp', 'w', 'W'] },
          { name: 'backward', keys: ['ArrowDown', 's', 'S'] },
          { name: 'left', keys: ['ArrowLeft', 'a', 'A'] },
          { name: 'right', keys: ['ArrowRight', 'd', 'D'] },
          { name: 'jump', keys: ['Space'] },
          { name: 'sprint', keys: ['Shift'] },
          { name: 'teleport', keys: ['t', 'T'] },
        ]}
      >
        <Avatar />
      </KeyboardControls>
      <RemoteAvatars />
    </>
  );
}

function scaleArgs(
  args: (number | ArrayLike<number> | { x: number; y: number; z: number })[],
  scale: Vector3,
) {
  const newArgs = args.slice();

  newArgs[0] = scaleVertices(newArgs[0] as ArrayLike<number>, scale);
  return newArgs;
}

function scaleVertices(vertices: ArrayLike<number>, scale: Vector3) {
  const scaledVerts = Array.from(vertices);

  for (let i = 0; i < vertices.length / 3; i++) {
    scaledVerts[i * 3] *= scale.x;
    scaledVerts[i * 3 + 1] *= scale.y;
    scaledVerts[i * 3 + 2] *= scale.z;
  }

  return scaledVerts;
}
