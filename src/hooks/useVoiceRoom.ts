import type { ConnectionDetails } from '#/types/livekit';
import { usePersistentUserChoices, type LocalUserChoices } from '@livekit/components-react';
import { RoomEvent, Room } from 'livekit-client';
import type {
  TrackPublishDefaults,
  RoomConnectOptions,
  RoomOptions,
} from 'livekit-client';
import { use, useCallback, useEffect, useMemo, useState } from 'react';

const ConnDetailsEndPoint = '/api/connection-details';

export interface UseVoiceRoomProps {
  roomName: string;
  options: { singlePeerConnection: boolean };
}

export function useVoiceRoom({ roomName, options }: UseVoiceRoomProps) {
    const {userChoices} = usePersistentUserChoices();

  // DNS and TLS state is cached by the browser, not the Room, so warming up on a separate Room
  // speeds up the conference Room's connect.
  // useEffect(() => {
  //   if (serverUrl) void new Room().prepareConnection(serverUrl);
  // }, [serverUrl]);

  const prepareConnectionDetails = async (username: string, roomName: string) => {
      const url = new URL(ConnDetailsEndPoint, window.location.origin);
      url.searchParams.append('roomName', roomName);
      url.searchParams.append('participantName', username);
      const connectionDetailsResp = await fetch(url.toString());
      const connectionDetailsData = await connectionDetailsResp.json();
      return connectionDetailsData;
    }
  );

  const roomOptions = useMemo((): RoomOptions => {
    const publishDefaults: TrackPublishDefaults = {
      dtx: false,
      red: true,
    };

    return {
      publishDefaults: publishDefaults,
      audioCaptureDefaults: {
        deviceId: userChoices.audioDeviceId,
      },
      singlePeerConnection: options.singlePeerConnection,
    };
  }, [userChoices]);

    const connectionDetails = use(prepareConnectionDetails(userChoices.username, roomName));
  

  const room = useMemo(() => new Room(roomOptions), []);

  const connectionOptions = useMemo((): RoomConnectOptions => {
    return {
      autoSubscribe: true,
    };
  }, []);

  useEffect(() => {
    if (!connectionDetails) return;

    room.on(RoomEvent.Disconnected, handleOnLeave);
    room.on(RoomEvent.EncryptionError, handleEncryptionError);
    room.on(RoomEvent.MediaDevicesError, handleError);

    room
      .connect(
        connectionDetails.serverUrl,
        connectionDetails.participantToken,
        connectionOptions,
      )
      .catch((error) => {
        handleError(error);
      });

    room.localParticipant.setMicrophoneEnabled(true).catch((error) => {
      handleError(error);
    });

    return () => {
      room.off(RoomEvent.Disconnected, handleOnLeave);
      room.off(RoomEvent.EncryptionError, handleEncryptionError);
      room.off(RoomEvent.MediaDevicesError, handleError);
    };
  }, [room, connectionDetails, userChoices]);

  const handleOnLeave = useCallback(() => {}, []);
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
}
