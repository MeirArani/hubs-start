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

export interface Attribution {
  name?: string;
  title?: string;
  author?: string;
  url?: string;
}

export interface Scene {
  account_id?: string;
  allow_promotion: boolean;
  allow_remixing: boolean;
  attribution?: string;
  attributions?: {
    content: Array<Attribution>;
    creator: string;
  };
  description?: string;
  model_url?: string;
  name: string;
  parent_scene_id?: string;
  project_id?: string;
  scene_id?: string;
  scene_project_url?: string;
  screenshot_url?: string;
  type?: string;
  url?: string;
}

export interface Hub {
  name: string;
  description: string;
  entry_mode: 'invite' | 'allow';
  screenshot_url: string;
  scene: Scene;
  room_size: number;
  allow_promotion: boolean;
  permissions: {
    spawn_camera: boolean;
    pin_objects: boolean;
    spawn_and_move_media: boolean;
    voice_chat: boolean;
    text_chat: boolean;
    spawn_drawing: boolean;
    spawn_emoji: boolean;
    fly: boolean;
  };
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
    hasSetupAudio: boolean;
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
  permissions: {
    close_hub: boolean;
    kick_users: boolean;
    update_hub: boolean;
    update_hub_promotion: boolean;
    spawn_and_move_media: boolean;
    text_chat: boolean;
  };
  hub: Hub;
  embedTokens?: Array<{ hubId: string; embedToken: string }>;
  onLoadActions?: Array<{ action: string; args: any }>;
  uploadPromotionTokens?: Array<{ fieldId: string; promotionToken: string }>;
  waitingOnAudio?: boolean;
  context: 'spectate' | 'play' | 'entry';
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
    hasSetupAudio: false,
    hasFoundFreeze: false,
    chatActive: false,
  },
  credentials: { email: null, token: null },
  profile: {
    avatarId: undefined,
    displayName: undefined,
  },
  permissions: {
    close_hub: false,
    kick_users: false,
    update_hub: false,
    update_hub_promotion: false,
    spawn_and_move_media: false,
    text_chat: true,
  },
  hub: {
    name: 'test-hub',
    description: 'test hub description',
    entry_mode: 'allow',
    screenshot_url: '',
    scene: {
      allow_promotion: false,
      allow_remixing: false,
      name: '',
    },
    room_size: 20,
    allow_promotion: true,
    permissions: {
      spawn_camera: true,
      pin_objects: true,
      spawn_and_move_media: true,
      voice_chat: true,
      text_chat: true,
      spawn_drawing: true,
      spawn_emoji: true,
      fly: true,
    },
  },
  remoteProfiles: [],
  waitingOnAudio: true,
  context: 'entry',
});
