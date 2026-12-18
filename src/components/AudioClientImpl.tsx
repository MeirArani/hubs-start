import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AudioConference,
  PreJoin,
  RoomContext,
} from '@livekit/components-react';
import type { LocalUserChoices } from '@livekit/components-react';
import type { ConnectionDetails } from '#/types/livekit';
import { Room, RoomEvent } from 'livekit-client';
import type {
  RoomConnectOptions,
  RoomOptions,
  TrackPublishDefaults,
} from 'livekit-client';
import { decodePassphrase } from '#/utils/livekit-client-utils';
import { getRouteApi } from '@tanstack/react-router';

export interface AudioClientProps {
  roomName: string;
  serverUrl?: string;
}

const ConnDetailsEndPoint = '/api/connection-details';

export default function AudioClient({ roomName, serverUrl }: AudioClientProps) {
  const [preJoinChoices, setPreJoinChoices] = useState<
    LocalUserChoices | undefined
  >();

  const preJoinDefaults = useMemo(() => {
    return { username: '', audioEnabled: true, videoEnabled: false };
  }, []);

  const [connectionDetails, setConnectionDetails] = useState<
    ConnectionDetails | undefined
  >(undefined);

  // DNS and TLS state is cached by the browser, not the Room, so warming up on a separate Room
  // speeds up the conference Room's connect.
  useEffect(() => {
    if (serverUrl) void new Room().prepareConnection(serverUrl);
  }, [serverUrl]);

  const handlePreJoinSubmit = useCallback(async (values: LocalUserChoices) => {
    setPreJoinChoices(values);
    const url = new URL(ConnDetailsEndPoint, window.location.origin);
    url.searchParams.append('roomName', roomName);
    url.searchParams.append('participantName', values.username);
    const connectionDetailsResp = await fetch(url.toString());
    const connectionDetailsData = await connectionDetailsResp.json();
    setConnectionDetails(connectionDetailsData);
  }, []);
  const handlePreJoinError = useCallback((e: any) => console.error(e), []);

  return (
    <main data-lk-theme="default" style={{ height: '100%' }}>
      {connectionDetails === undefined || preJoinChoices === undefined ? (
        <div style={{ display: 'grid', placeItems: 'center', height: '100%' }}>
          <PreJoin
            defaults={preJoinDefaults}
            onSubmit={handlePreJoinSubmit}
            onError={handlePreJoinError}
          />
        </div>
      ) : (
        <AudioConferenceComponent
          connectionDetails={connectionDetails}
          userChoices={preJoinChoices}
          options={{
            singlePeerConnection: false,
          }}
        />
      )}
    </main>
  );
}

function AudioConferenceComponent(props: {
  userChoices: LocalUserChoices;
  connectionDetails: ConnectionDetails;
  options: {
    singlePeerConnection: boolean;
  };
}) {
  const roomOptions = useMemo((): RoomOptions => {
    const publishDefaults: TrackPublishDefaults = {
      dtx: false,
      red: true,
    };

    return {
      publishDefaults: publishDefaults,
      audioCaptureDefaults: {
        deviceId: props.userChoices.audioDeviceId,
      },
      singlePeerConnection: props.options.singlePeerConnection,
    };
  }, [props.userChoices]);

  const room = useMemo(() => new Room(roomOptions), []);

  const connectionOptions = useMemo((): RoomConnectOptions => {
    return {
      autoSubscribe: true,
    };
  }, []);

  useEffect(() => {
    room.on(RoomEvent.Disconnected, handleOnLeave);
    room.on(RoomEvent.EncryptionError, handleEncryptionError);
    room.on(RoomEvent.MediaDevicesError, handleError);

    room
      .connect(
        props.connectionDetails.serverUrl,
        props.connectionDetails.participantToken,
        connectionOptions,
      )
      .catch((error) => {
        handleError(error);
      });
    if (props.userChoices.videoEnabled) {
      room.localParticipant.setCameraEnabled(true).catch((error) => {
        handleError(error);
      });
    }
    if (props.userChoices.audioEnabled) {
      room.localParticipant.setMicrophoneEnabled(true).catch((error) => {
        handleError(error);
      });
    }

    return () => {
      room.off(RoomEvent.Disconnected, handleOnLeave);
      room.off(RoomEvent.EncryptionError, handleEncryptionError);
      room.off(RoomEvent.MediaDevicesError, handleError);
    };
  }, [room, props.connectionDetails, props.userChoices]);

  const handleOnLeave = useCallback(
    () =>
      router.redirect({
        to: '/',
      }),
    [router],
  );
  const handleError = useCallback((error: Error) => {
    console.error(error);
    alert(
      `Encountered an unexpected error, check the console logs for details: ${error.message}`,
    );
  }, []);

  const handleEncryptionError = useCallback((error: Error) => {
    console.error(error);
    alert(
      `Encountered an unexpected encryption error, check the console logs for details: ${error.message}`,
    );
  }, []);

  const router = getRouteApi('/rooms/$roomName');
  return (
    <div className="lk-room-container">
      <RoomContext.Provider value={room}>
        <AudioConference />
      </RoomContext.Provider>
    </div>
  );
}

export function useSetupE2EE() {
  const e2eePassphrase =
    typeof window !== 'undefined'
      ? decodePassphrase(location.hash.substring(1))
      : undefined;

  const worker: Worker | undefined =
    typeof window !== 'undefined' && e2eePassphrase
      ? new Worker(new URL('livekit-client/e2ee-worker', import.meta.url))
      : undefined;

  return { worker, e2eePassphrase };
}
