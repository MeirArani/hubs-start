import { useRoom, useRoomState } from '#/core/colyseus';
import RemoteAvatar from './RemoteAvatar';

export default function RemoteAvatars({}: {}) {
  const { room } = useRoom();
  const players = useRoomState((s: any) => s.playerIds) as Array<string>;

  return (
    <>
      {players
        .filter((player) => player != room?.sessionId)
        .map((player) => (
          <RemoteAvatar key={player} playerId={player} />
        ))}
    </>
  );
}
