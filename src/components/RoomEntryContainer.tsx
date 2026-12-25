import { Modal } from '#/react-components/modal/Modal';
import { store } from '#/store/store';
import { getRouteApi } from '@tanstack/react-router';
import { useSelector } from '@tanstack/react-store';
import { useContext } from 'react';
import { useCssBreakpoints } from 'react-use-css-breakpoints';
import { m } from '#/paraglide/messages';
import AppLogo from '#/react-components/AppLogo';
import Button from '#/react-components/input/Button';
import { Column } from '#/react-components/layout/Column';
import EnterIcon from '#/react-components/icons/Enter.svg?react';
import ShowIcon from '#/react-components/icons/Show.svg?react';
import SettingsIcon from '#/react-components/icons/Settings.svg?react';
import { HubUIContext } from '#/react-components/UIRoot';
import { useRoom } from '#/core/colyseus';

export default function RoomEntryContainer() {
  const routeApi = getRouteApi('/$hubId/entry');
  const params = routeApi.useParams();
  const navigate = routeApi.useNavigate();
  const { room } = useRoom();
  const breakpoint = useCssBreakpoints();
  const { hasChangedNameOrPronouns } = useSelector(
    store,
    (state) => state.activity,
  );
  const roomName = useSelector(store, (state) => state.hub.name);

  const onJoinRoom = () => {
    if (!hasChangedNameOrPronouns) {
      void navigate({
        to: '/$hubId/profile',
        params: { hubId: params.hubId },
      });
    }
  };

  const { dispatchState } = useContext(HubUIContext);

  return (
    <Modal disableFullscreen>
      <Column
        center
        lastChildMargin={false}
        className="py-6 px-2 [&>*>button]:w-39 lg:p-6 "
      >
        {breakpoint !== 'sm' && breakpoint !== 'md' && (
          <AppLogo className="h-auto max-w-65 max-h-35 object-contain object-center mt-4 mx-4 m-8" />
        )}
        <div className="flex flex-col items-center mb-4">
          <h5>{m['room-entry-modal.room-name-label']()}</h5>
          <p className="text-sm text-center text-black">{roomName}</p>
        </div>
        <Column center gap className="mx-4 lg:mx-2">
          <Button leftAligned preset="accent4" onClick={onJoinRoom}>
            <EnterIcon className="*:stroke-white" />
            <span>{m['room-entry-modal.join-room-button']()}</span>
          </Button>
          {/* {showEnterOnDevice && (
            <Button
              leftAligned
              preset="accent5"
              onClick={() => {
                console.log('Entering on Device...');
              }}
            >
              <VRIcon className="**:fill-white shrink-0" />
              <span>{m['room-entry-modal.enter-on-device-button']()}</span>
            </Button>
          )} */}

          <Button
            leftAligned
            preset="accent2"
            onClick={() => {
              if (room) room.send('setSpectate', { spectating: true });
              store.setState((prev) => ({ ...prev, context: 'spectate' }));
              void navigate({ to: '/$hubId' });
            }}
          >
            <ShowIcon className="*:stroke-white" />
            <span>{m['room-entry-modal.spectate-button']()}</span>
          </Button>

          {breakpoint !== 'sm' && (
            <>
              <hr className="max-lg:hidden!" />
              <Button
                leftAligned
                preset="transparent"
                className="max-lg:hidden!"
                onClick={() => {
                  if (dispatchState)
                    dispatchState({
                      type: 'toggleSidebar',
                      id: 'room-settings',
                    });
                }}
              >
                <SettingsIcon className="shrink-0" />
                <span>{m['room-entry-modal.room-settings-button']()}</span>
              </Button>
            </>
          )}
        </Column>
      </Column>
    </Modal>
  );
}
