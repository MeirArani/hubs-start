import RoomEntryContainer from '#/components/RoomEntryContainer';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/$hubId/entry')({
  component: RoomEntryContainer,
});
