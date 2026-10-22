import {
  Box,
  Environment,
  KeyboardControls,
  OrbitControls,
  PointerLockControls,
} from '@react-three/drei';
import NewCharacterController from './NewController';
import { RigidBody } from '@react-three/rapier';
import { Camera, Vector3 } from 'three';

export default function TestScene() {
  return (
    <>
      <Sandbox />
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
        <NewCharacterController />
      </KeyboardControls>
    </>
  );
}

function Sandbox() {
  return (
    <>
      <Environment preset="warehouse" />
      <RigidBody type="fixed" colliders="trimesh">
        <Box args={[50, 1, 50]} rotation-x={0}>
          <meshBasicMaterial color={'brown'} />
        </Box>
      </RigidBody>
      <RigidBody type="fixed" colliders="cuboid">
        <Box args={[1, 1, 1]} position={new Vector3(5, 1, 0)}>
          <meshBasicMaterial color={'blue'} />
        </Box>
      </RigidBody>
    </>
  );
}
