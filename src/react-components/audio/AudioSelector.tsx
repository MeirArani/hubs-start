import { useEffect, useMemo, useState } from 'react';
import Button from '../input/Button';
import { getRouteApi } from '@tanstack/react-router';
import {
  MediaDeviceMenu,
  usePersistentUserChoices,
  usePreviewTracks,
} from '@livekit/components-react';
import { store } from '#/store/store';
import { Modal } from '../modal/Modal';
import BackButton from '../input/BackButton';
import { Column } from '../layout/Column';
import Spinner from '../misc/Spinner';
import VolumeLevelBar from '../misc/VolumeLevelBar';
import ToggleInput from '../input/ToggleInput';
import { m } from '#/paraglide/messages';
import SelectInputField from '../input/SelectInputField';
import ToolTip from '../layout/ToolTip';
import MicrophoneIcon from '#/react-components/icons/Microphone.svg?react';
import MicrophoneMutedIcon from '#/react-components/icons/MicrophoneMuted.svg?react';
import VolumeOffIcon from '#/react-components/icons/VolumeOff.svg?react';
import type { LocalAudioTrack } from 'livekit-client';
import InfoIcon from '@/react-components/icons/Info.svg?react';
import { Track } from 'livekit-client';

export interface AudioSelectorProps {}

export default function AudioSelector() {
  const [selectionState, setSelectionState] = useState<
    'granted' | 'prompted' | 'rejected'
  >('prompted');

  const {
    userChoices: initUserChoices,
    saveAudioInputDeviceId,
    saveAudioInputEnabled,
  } = usePersistentUserChoices({ defaults: { videoEnabled: false } });

  const [userChoices, setUserChoices] = useState(initUserChoices);

  const [audioDeviceId, setAudioDeviceId] = useState<string>(
    userChoices.audioDeviceId,
  );
  const [audioEnabled, setAudioEnabled] = useState<boolean>(
    userChoices.audioEnabled,
  );

  useEffect(() => {
    saveAudioInputDeviceId(audioDeviceId);
  }, [audioDeviceId, saveAudioInputDeviceId]);

  useEffect(() => {
    saveAudioInputEnabled(audioEnabled);
  }, [audioEnabled, saveAudioInputEnabled]);

  const tracks = usePreviewTracks(
    {
      audio: true,
      video: false,
    },
    // (e) => {
    //   console.log('ERROR!');
    //   setSelectionState('rejected');
    // },
  );

  const audioTrack = useMemo(
    () =>
      tracks?.filter(
        (track) => track.kind === Track.Kind.Audio,
      )[0] as LocalAudioTrack,
    [tracks],
  );

  useEffect(() => {
    if (tracks) {
      setSelectionState('granted');
    }
  }, [tracks]);

  useEffect(() => {
    setUserChoices((prev) => ({
      ...prev,
      audioEnabled: audioEnabled,
      audioDeviceId: audioDeviceId,
    }));
  }, [audioEnabled, audioDeviceId]);

  //   console.log('CURRENT STATE', selectionState);
  // const { micDeviceChanged, micDevices } = useMicrophone(scene);
  //   const canVoiceChat = useCan("voice_chat");
  const canVoiceChat = true;
  //   const { speakerDeviceChanged, speakerDevices } = useSpeakers();
  //   const { playSound } = useSound({
  //     scene,
  //     sound: SOUND_SPEAKER_TONE
  //   });
  //   const [isMicMutedOnEntry, setIsMicMutedOnEntry] = useState(APP.store.state.preferences["muteMicOnEntry"]);
  //   const onChangeMicrophoneMuted = useCallback(({ target: { checked: muted } }) => {
  //     setIsMicMutedOnEntry(muted);
  //     APP.store.update({
  //       preferences: { muteMicOnEntry: muted }
  //     });
  //   }, []);

  // const [isMicMutedOnEntry, setIsMicMutedOnEntry] = useState(
  //   store.state.preferences.micMsuteOnEntry,
  // );

  // const isAudioInputSelectAvailable = true;
  // const { isMicEnabled, permissionStatus } = useMicrophoneStatus(scene);
  const isAudioOutputSelectAvailable = true;
  const isMicrophoneEnabled = true;
  const isMicrophoneMuted = false;
  const iconStyle = isMicrophoneEnabled
    ? 'w-12 h-12 text-text-primary [&>path]:stroke-1'
    : 'w-12 h-12 text-disabled-text [&>path]:stroke-1 [&>path]:text-disabled-icon';

  const navigate = getRouteApi('/$hubId/audio').useNavigate();
  return (
    <Modal
      title={m['mic-setup-modal.title']()}
      beforeTitle={
        <BackButton
          onClick={() => {
            void navigate({ to: '/$hubId/profile' });
          }}
        />
      }
    >
      <Column
        center
        padding="lg"
        grow
        gap={'2xl'}
        className="**:[&>p]:text-sm **:[&>p]:font-medium **:[&>p]:leading-[1.2] last:mt-auto"
      >
        <p>{m['mic-setup-modal.check-mic']()}</p>
        <div className="flex gap-6 max-sm:flex-wrap">
          <div className="w-50 flex flex-auto flex-col gap-2.5 p-5 items-center border border-toolbar-basic-border bg-transparent transition-colors">
            {(canVoiceChat && (
              <>
                <div className="flex mb-2.5">
                  <div>
                    {selectionState === 'prompted' && (
                      <div className="absolute -ml-2.75 -mt-2.75">
                        {/* <Spinner /> */}
                      </div>
                    )}
                    {selectionState === 'granted' &&
                    isMicrophoneEnabled &&
                    !!isMicrophoneMuted ? (
                      <MicrophoneIcon className={`${iconStyle}`} />
                    ) : (
                      <MicrophoneMutedIcon className={`${iconStyle}`} />
                    )}
                  </div>
                  {selectionState === 'granted' && (
                    <>{<VolumeLevelBar type="mic" className="w-6 h-full" />}</>
                  )}
                </div>
                <div className="h-12 mb-2.5 flex items-center gap-2.5">
                  {selectionState === 'granted' ? (
                    <>
                      <ToggleInput
                        label={m['mic-setup-modal.mute-mic-toggle-v2']()}
                        checked={isMicrophoneMuted}
                        onChange={(e) => {
                          setAudioEnabled(e.currentTarget.checked);
                          store.setState((prev) => ({
                            ...prev,
                            preferences: {
                              ...prev.preferences,
                              muteMicOnEntry: e.currentTarget.checked,
                            },
                          }));
                        }}
                      />
                      <ToolTip
                        location="right"
                        category="primary"
                        description="Toggle mic on/off anytime after you enter the room (M)"
                      >
                        <InfoIcon className="text-darkgrey" />
                      </ToolTip>
                    </>
                  ) : (
                    (selectionState === 'prompted' && (
                      <p>{m['mic-setup-modal.mic-permission-prompt']()}</p>
                    )) ||
                    (selectionState === 'rejected' && (
                      <p>
                        <span className="text-sm font-bold">
                          {m['mic-setup-modal.error-title']()}
                        </span>{' '}
                        {m['mic-setup-modal.error-description']()}
                      </p>
                    ))
                  )}
                </div>
                {selectionState === 'granted' && (
                  // isAudioInputSelectAvailable && (
                  //   <div className="flex flex-col flex-auto gap-2.5 self-stretch">
                  //     <p className="self-start">
                  //       {m['mic-setup-modal.microphone-text']()}
                  //     </p>
                  //     <SelectInputField
                  //       className="w-full max-w-none"
                  //       buttonClassName="selectionInput"
                  //       onChange={() => {}}
                  //       value=""
                  //       options={['test', 'test2']}
                  //       items={['test', 'test2']}
                  //       // {...microphoneOptions}
                  //     />
                  //   </div>
                  // )
                  <div className="flex gap-2.5 self-stretch">
                    <p className="self-center">
                      {m['mic-setup-modal.microphone-text']()}
                    </p>
                    <MediaDeviceMenu
                      initialSelection={audioDeviceId}
                      kind="audioinput"
                      disabled={!audioTrack}
                      tracks={{ audioinput: audioTrack }}
                      onActiveDeviceChange={(_, id) => setAudioDeviceId(id)}
                    />
                  </div>
                )}
              </>
            )) || (
              <div className="flex flex-col flex-auto items-center justify-center gap-5">
                {/* <MicrophoneMutedIcon className={iconStyle} /> */}
                <p className="text-disabled-text">
                  {m['mic-setup-modal.voice-chat-disabled']()}
                </p>
              </div>
            )}
          </div>
          <div className="w-50 flex flex-col flex-auto gap-2.5 p-5 items-center justify-center border border-toolbar-basic-border bg-transparent rounded transition-colors ">
            <div className="flex mb-2.5">
              {/* <VolumeOffIcon className={`${iconStyle} mr-1.25`} /> */}
              {/* <> {<VolumeLevelBar type="mixer" className="w-6 h-full" />} </> */}
            </div>
            <div className="h-12 mb-2.5 flex items-center gap-2.5">
              <Button preset="basic" sm onClick={() => {}}>
                {m['mic-setup-modal.test-audio-button']()}
              </Button>
            </div>
            {/* {selectionState === 'granted' && isAudioOutputSelectAvailable && (
              <div className="flex flex-col flex-auto gap-2.5 self-stretch">
                <p className="self-start">
                  {m['mic-setup-modal.speakers-text']()}
                </p>
                <SelectInputField
                  onChange={() => {}}
                  className="w-full max-w-none"
                  buttonClassName="selectionInput"
                  value={''}
                  options={[]}
                  items={[]}
                  //{...speakerOptions}
                />
              </div>
            )} */}
          </div>
        </div>
        <Button
          id="EntryButton"
          preset="primary"
          onClick={() => {
            store.setState((state) => ({
              ...state,
              activity: { ...state.activity, hasSetupAudio: true },
              context: 'play',
            }));
            void navigate({ to: '/$hubId' });
          }}
        >
          {m['mic-setup-modal.enter-room-button']()}
        </Button>
      </Column>
    </Modal>
  );
}
