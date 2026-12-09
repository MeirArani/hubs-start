import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/rooms/$roomName')({
  component: RouteComponent,
});

function RouteComponent() {
  const { roomName } = Route.useParams();
  return <div>Hello "/rooms/{roomName}"!</div>;
}
