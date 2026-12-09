import { useState } from 'react';
import type { LocalUserChoices } from '@livekit/components-react';

export interface AudioClientProps {
  roomName: string;
}

export default function AudioClient({ roomName }: AudioClientProps) {
  const [preJoinChoices, setPreJoinChoices] = useState<
    LocalUserChoices | undefined
  >();

  console.log(roomName);
  // const preJoinDefaults = {username: }
}
