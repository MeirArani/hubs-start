import ProfileEntryPanel from '#/components/ProfileEntryPanel';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/$hubId/profile')({
  component: ProfileEntryPanel,
});
