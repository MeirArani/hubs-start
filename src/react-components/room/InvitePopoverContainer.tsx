import type { Hub } from '#/store/store';
import type { InvitePopoverButtonProps } from './InvitePopover';

export interface InvitePopoverContainerProps extends Omit<
  InvitePopoverButtonProps,
  'url' | 'shareUrlHandler'
> {
  hub: Hub;
}

export function InvitePopoverContainer({ hub }: InvitePopoverContainerProps) {
  // const router = useRouter();

  // const permissions = useSelector(store, (state) => state.permissions);

  // const embedToken =
  //   hub.embed_token ||
  //   store.state.embedTokens?.find((entry) => entry.hubId === hub.hub_id)
  //     ?.embedToken;

  // const url = `${router.origin}${
  //   router.buildLocation({
  //     to: '.',
  //     search: { embed_token: embedToken },
  //   }).publicHref
  // }`;

  // const embedText = embedToken
  //   ? `<iframe src="${url}" style="width: 1024px; height: 768px;" allow="microphone; camera; vr; speaker;"></iframe>`
  //   : undefined;

  // const popoverApiRef = useRef<PopoverAPI | null>(null);

  // const inviteRequired = hub.entry_mode === 'invite';
  // const canGenerateInviteUrl = permissions.update_hub;

  // const { fetchingInvite, inviteUrl, revokeInvite } = useInviteUrl({
  //   hubChannel,
  //   disabled: !inviteRequired || !canGenerateInviteUrl,
  // });

  // if (inviteRequired && !canGenerateInviteUrl) {
  //   return null;
  // }

  return <></>;

  // return (
  //   <InvitePopoverButton
  //     inviteRequired={inviteRequired}
  //     fetchingInvite={fetchingInvite}
  //     inviteUrl={inviteUrl}
  //     revokeInvite={revokeInvite}
  //     shareUrlHandler={() => {
  //       shareInviteUrl.bind(
  //         null,
  //         inviteRequired && inviteUrl ? inviteUrl : url,
  //         {
  //           roomName: hub.name,
  //           appName: m['app-name'](),
  //         },
  //       );
  //     }}
  //     url={url}
  //     embed={embedText}
  //     popoverApiRef={popoverApiRef}
  //     {...rest}
  //   />
  // );
}
