import { KeyboardControls } from '@react-three/drei';
import { Avatar } from './Avatar';
import RemoteAvatars from './RemoteAvatars';
import type { InputHandle } from '@colyseus/sdk';
import { useContext } from 'react';
import type { RefObject } from 'react';
import type { BufferGeometry, Group, Material, Mesh } from 'three';
import type { RapierCollider, RapierRigidBody } from '@react-three/rapier';
import { HubContext } from '#/react-components/context/HubsContext';
import { useThree } from '@react-three/fiber';

export interface AvatarManagerProps {
  input: InputHandle | undefined;
  skin: RefObject<Mesh<BufferGeometry, Material> | null> | undefined;
  group: RefObject<Group | null> | undefined;
  collider: RefObject<RapierCollider> | undefined;
  rb: RefObject<RapierRigidBody> | undefined;
}

export default function AvatarManager({
  input,
  skin,
  group,
  collider,
  rb,
}: AvatarManagerProps) {
  return (
    <>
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
        // domElement={document.getElementById('three-canvas')!}
      >
        <Avatar
          input={input}
          skin={skin}
          group={group}
          collider={collider}
          rb={rb}
          // userData={{ username: hub.scene?. || 'guest' }}
        />
      </KeyboardControls>
      <RemoteAvatars />
    </>
  );
}
