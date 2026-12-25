import { KeyboardControls } from '@react-three/drei';
import { LocalAvatar } from './LocalAvatar';
import type { InputHandle } from '@colyseus/sdk';
import type { RefObject } from 'react';
import type { BufferGeometry, Group, Material, Mesh } from 'three';
import type { RapierCollider, RapierRigidBody } from '@react-three/rapier';
import { useSelector } from '@tanstack/react-store';
import { store } from '#/store/store';

export interface AvatarManagerProps {
  input: InputHandle | undefined;
  skin: RefObject<Mesh<BufferGeometry, Material> | null> | undefined;
  group: RefObject<Group | null> | undefined;
  collider: RefObject<RapierCollider> | undefined;
  rb: RefObject<RapierRigidBody> | undefined;
}

export default function LocalAvatarManager({
  input,
  skin,
  group,
  collider,
  rb,
}: AvatarManagerProps) {
  // const { context } = useSelector(store, (state) => state);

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
      >
        <LocalAvatar
          input={input}
          skin={skin}
          group={group}
          collider={collider}
          rb={rb}
        />
      </KeyboardControls>
      )
    </>
  );
}
