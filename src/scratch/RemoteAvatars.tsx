import { useRoom, useRoomState, useSessionEntity } from '#/routes/scratch';
import RemoteAvatar from './RemoteAvatar';

export default function RemoteAvatars({}: {}) {
  const players = useRoomState((s: any) => s.playerIds) as string[];
  const { room } = useRoom();

  console.log(players);
  return (
    <>
      {players &&
        players
          .filter((player) => player != room?.sessionId)
          .map((id) => <RemoteAvatar key={id} playerId={id} />)}
    </>
  );
}
