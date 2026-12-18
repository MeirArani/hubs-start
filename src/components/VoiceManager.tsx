import { store } from '#/store/store';
import type { ConnectionDetails } from '#/types/livekit';
import {
  AudioConference,
  RoomContext,
  usePersistentUserChoices,
} from '@livekit/components-react';
import { getRouteApi } from '@tanstack/react-router';
import { useSelector } from '@tanstack/react-store';
import { Room, RoomEvent } from 'livekit-client';
import type {
  RoomConnectOptions,
  RoomOptions,
  TrackPublishDefaults,
} from 'livekit-client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { error } from 'three';

const ConnDetailsEndPoint = '/api/connection-details';

export default function VoiceManager() {
  const routeApi = getRouteApi('/$hubId');

  const { hubId } = routeApi.useParams();

  const [connectionDetails, setConnectionDetails] = useState<
    ConnectionDetails | undefined
  >(undefined);

  const { userChoices } = usePersistentUserChoices();

  useEffect(() => {
    async function getConnectionDetails() {
      console.log('ATTEMPTING CONNECTION:', userChoices);
      const url = new URL(ConnDetailsEndPoint, window.location.origin);
      url.searchParams.append('roomName', hubId);
      url.searchParams.append('participantName', userChoices.username);
      const connectionDetailsResp = await fetch(url.toString());
      const connectionDetailsData = await connectionDetailsResp.json();
      console.log('Connection data: ', connectionDetailsData);
      setConnectionDetails(connectionDetailsData);
    }
    void getConnectionDetails();
  }, [userChoices]);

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
      singlePeerConnection: false,
    };
  }, [userChoices]);

  const room = useMemo(() => new Room(roomOptions), []);

  const connectionOptions = useMemo((): RoomConnectOptions => {
    return {
      autoSubscribe: true,
    };
  }, []);

  const handleOnLeave = useCallback(() => {
    void room.disconnect();
  }, [room]);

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
    // room.localParticipant.setCameraEnabled(false).catch((e) => {
    //   handleError(e);
    // });
    if (userChoices.audioEnabled) {
      room.localParticipant.setMicrophoneEnabled(true).catch((e) => {
        handleError(e);
      });
    }

    return () => {
      room.off(RoomEvent.Disconnected, handleOnLeave);
      room.off(RoomEvent.EncryptionError, handleEncryptionError);
      room.off(RoomEvent.MediaDevicesError, handleError);
    };
  }, [userChoices, connectionDetails]);

  return (
    <>
      <RoomContext.Provider value={room}>
        <AudioConference />
      </RoomContext.Provider>
    </>
  );
}
