import { m } from '#/paraglide/messages';
import BackButton from '#/react-components/input/BackButton';
import { Modal } from '#/react-components/modal/Modal';
import { AvatarSettingsContent } from '#/react-components/room/AvatarSettingsContent';
import { getRouteApi } from '@tanstack/react-router';

export default function ProfileEntryPanel() {
  const navigate = getRouteApi('/$hubId/profile').useNavigate();
  return (
    <>
      <Modal
        title={m['avatar-setup-sidebar.title']()}
        beforeTitle={
          <BackButton
            onClick={() => {
              void navigate({
                to: '/$hubId/entry',
              });
            }}
          />
        }
      >
        <AvatarSettingsContent />
      </Modal>
    </>
  );
}
