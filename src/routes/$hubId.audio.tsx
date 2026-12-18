import { createFileRoute } from '@tanstack/react-router';
import AudioSelector from '#/react-components/audio/AudioSelector';

export const Route = createFileRoute('/$hubId/audio')({
  component: RouteComponent,
  ssr: false,
  // validateSearch: z.object({ username: z.string() }),
  // loaderDeps: ({ search: { username } }) => ({ username }),
  // loader: async ({ params: { hubId }, deps: { username } }) => {
  //   const url = new URL('/api/connection-details', window.location.origin);
  //   url.searchParams.append('roomName', hubId);
  //   url.searchParams.append('participantName', username);
  //   const connectionDetailsResp = await fetch(url.toString());
  //   const connectionDetailsData = await connectionDetailsResp.json();
  //   return connectionDetailsData as ConnectionDetails;
  // },
});

// REIMP Props
function RouteComponent() {
  return <AudioSelector />;
}
