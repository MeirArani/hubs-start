import { createFileRoute, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { zodValidator } from '@tanstack/zod-adapter';
import HubAppRoot from '#/components/HubAppRoot';
import { store } from '#/store/store';

const HubSearchParams = z.object({
  hub_invite_id: z.string().optional().catch(''),
  embed_token: z.string().optional().catch(''),
  debugLocalScene: z.boolean().optional().catch(false),
  waypoint: z.string().optional().catch(''),
});

type HubSearchParams = z.infer<typeof HubSearchParams>;

export const Route = createFileRoute('/$hubId')({
  component: HubAppRoot,
  ssr: false,
  validateSearch: zodValidator(HubSearchParams),
  beforeLoad: (ctx) => {
    if (ctx.matches.length > 2) return;
    if (store.state.context === 'spectate') return;
    if (!store.state.activity.hasAcceptedProfile) {
      console.log('To entry');
      throw redirect({ to: '/$hubId/entry', params: ctx.params });
    } else if (!store.state.activity.hasSetupAudio) {
      throw redirect({ to: '/$hubId/audio', params: ctx.params });
    }
  },
});
