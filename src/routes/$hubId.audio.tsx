import { createFileRoute, redirect } from '@tanstack/react-router';
import AudioSelector from '#/react-components/audio/AudioSelector';
import { store } from '#/store/store';

export const Route = createFileRoute('/$hubId/audio')({
  component: RouteComponent,
  ssr: false,
  beforeLoad: (ctx) => {
    if (!store.state.activity.hasAcceptedProfile) {
      console.log(store.state);
      throw redirect({ to: '/$hubId/entry', params: ctx.params });
    }
  },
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
