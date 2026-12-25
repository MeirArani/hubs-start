// oxlint-disable typescript/no-unnecessary-condition
import { applyInput } from '#/colyseus/shared/sim';
import type { AvatarCommand } from '#/colyseus/shared/sim';
import {
  useAttachAll,
  useInput,
  usePredict,
  useRoom,
  useSessionEntity,
} from '#/core/colyseus';
import { useCharacterController } from '#/hooks/useCharacterController';
import { useRapier } from '@react-three/rapier';
import type { RapierCollider, RapierRigidBody } from '@react-three/rapier';
import { useEffect, useRef } from 'react';
import type { BufferGeometry, Group, Material, Mesh } from 'three';
import LocalAvatarManager from './AvatarManager';
import type { Player } from '#/colyseus/rooms/schema/HubRoomState';
import RemoteAvatars from './RemoteAvatars';
import { useSelector } from '@tanstack/react-store';
import { store } from '#/store/store';
import SpectateRoot from './SpectateRoot';
import EntryRoot from './EntryRoot';

export default function EntityRoot() {
  const { world, step } = useRapier();
  const { context } = useSelector(store, (state) => state);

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

  const me = useSessionEntity('players') as Player;

  const predict = usePredict();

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

  // Prepare Physics Networking
  useEffect(() => {
    if (!predict) return;
    if (!input) return;
    if (!controller.current) return;
    if (!skin.current) return;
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
        if (w.player) {
          applyInput(
            // @ts-ignore and these too
            w.player,
            // @ts-ignore need to fix these issues
            w.characterRigidBody,
            w.controller,
            cmd as AvatarCommand,
            ctx.dt,
          );
        }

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
      // predict.dispose();
      simRef.current = null;
    };
  }, [input, predict]);

  return (
    <>
      {context === 'play' && (
        <LocalAvatarManager
          input={input}
          skin={skin}
          group={groupRef}
          collider={characterColliderRef}
          rb={characterRigidBody}
        />
      )}
      {context === 'spectate' && <SpectateRoot />}
      {context === 'entry' && <EntryRoot />}
      <RemoteAvatars />
    </>
  );
}
