import { m } from '#/paraglide/messages';
import BackButton from '#/react-components/input/BackButton';
import { Modal } from '#/react-components/modal/Modal';
import { AvatarSettingsContent } from '#/react-components/room/AvatarSettingsContent';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/$hubId/profile')({
  component: ProfileEntryPanel,
});

function ProfileEntryPanel() {
  const navigate = Route.useNavigate();
  return (
    <>
      <Modal
        title={m['avatar-setup-sidebar.title']()}
        beforeTitle={
          <BackButton
            onClick={() => {
              navigate({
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
