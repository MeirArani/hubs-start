import { useEntityInstance, useRoom, useRoomState } from '#/core/colyseus';
import { useSelector } from '@tanstack/react-store';
import RemoteAvatar from './RemoteAvatar';
import { store } from '#/store/Store';
import { socket } from '#/socket.client';
import type { PlayerMetadata } from '#/colyseus/rooms/schema/HubRoomState';

export default function RemoteAvatars({}: {}) {
  const { room } = useRoom();
  const players = useRoomState((s: any) => s.playerIds) as Array<string>;

  return (
    <>
      {players &&
        players
          .filter((player) => player != room?.sessionId)
          .map((player) => <RemoteAvatar key={player} playerId={player} />)}
    </>
  );
}
