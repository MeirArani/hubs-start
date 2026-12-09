import {
  getDefaultMaxResolutionHeight,
  getDefaultMaxResolutionWidth,
} from '#/utils/screen-orientation';
import { createStore } from '@tanstack/store';

interface Profile {
  avatarId?: string;
  displayName?: string;
  pronouns?: string;
}

interface HubsStore {
  preferences: {
    cursorSize: number;
    theme: string;
    maxResolution: { width: number; height: number };
    micMuteOnEntry: boolean;
  };
  activity: {
    entryCount?: number;
    hasAcceptedProfile: boolean;
    hasChangedNameOrPronouns: boolean;
    hasFoundFreeze: boolean;
    lastEnteredAt?: Date;
    chatActive: boolean;
  };
  credentials: {
    email: string | null;
    token: string | null;
  };
  profile: Profile;
  remoteProfiles: Array<Profile>;
  creatorAssignmentTokens?: Array<{
    hubId: string;
    creatorAssignmentToken: string;
  }>;
  embedTokens?: Array<{ hubId: string; embedToken: string }>;
  onLoadActions?: Array<{ action: string; args: any }>;
  uploadPromotionTokens?: Array<{ fieldId: string; promotionToken: string }>;
  waitingOnAudio?: boolean;
}

interface HubsStoreActions {
  updateMaxResolution: (newMaxResolution: {
    width: number;
    height: number;
  }) => void;
}

export const store = createStore<HubsStore>({
  preferences: {
    cursorSize: 1,
    theme: 'default',
    maxResolution: {
      width: getDefaultMaxResolutionWidth(),
      height: getDefaultMaxResolutionHeight(),
    },
    micMuteOnEntry: false,
  },
  activity: {
    hasAcceptedProfile: false,
    hasChangedNameOrPronouns: false,
    hasFoundFreeze: false,
    chatActive: false,
  },
  credentials: { email: null, token: null },
  profile: {
    avatarId: undefined,
    displayName: undefined,
  },
  remoteProfiles: [],
  waitingOnAudio: false,
});
