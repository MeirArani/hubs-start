import { useState } from 'react';
import type { LocalUserChoices } from '@livekit/components-react';
import {
  formatChatMessageLinks,
  PreJoin,
  RoomContext,
  VideoConference,
} from '@livekit/components-react';

export interface AudioClientProps {
  roomName: string;
}

export default function AudioClient({ roomName }: AudioClientProps) {
  const [preJoinChoices, setPreJoinChoices] = useState<
    LocalUserChoices | undefined
  >();

  // const preJoinDefaults = {username: }
}
