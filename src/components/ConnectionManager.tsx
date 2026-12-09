import { store } from '#/store/store';
import { useSelector } from '@tanstack/react-store';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import type {
  DisplayNameChangedEvent,
  MessageEventServer,
  WelcomeEvent,
} from '../../socket-types';
import { socket } from '#/socket.client';
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import { useRoom, useSessionEntity } from '#/core/colyseus';

export interface ConnectionManagerProps {}

export default function ConnectionManager({
  children,
}: {
  children: ReactNode;
}) {
  useEffect(() => {
    socket.connect();

    return () => {
      socket.disconnect();
    };
  }, [socket]);

  // const profile = useSelector(store, (state) => state.profile);
  // console.log('re render');
  // console.log(profile);
  const me = useSessionEntity('playerMetadata');

  const navigate = useNavigate({ from: '/$hubId' });

  if (me?.displayName === 'guest') {
    void navigate({ to: '/$hubId/entry' });
  }

  return <>{children}</>;
}
