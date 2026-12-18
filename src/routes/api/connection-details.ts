import type { ConnectionDetails } from '#/types/livekit';
import { createFileRoute } from '@tanstack/react-router';
import { AccessToken } from 'livekit-server-sdk';
import type { AccessTokenOptions, VideoGrant } from 'livekit-server-sdk';
import { z } from 'zod';

const API_KEY = 'devkey';
const API_SECRET = 'secret';
const LIVEKIT_URL = 'http://127.0.0.1:7880';
const COOKIE_KEY = 'random-participant-postfix';

const connectionDetailsSchema = z.object({
  roomName: z.string().min(1, 'xxxx'),
  participantName: z.string().min(1, 'guest'),
  metadata: z.string().optional(),
});

export const Route = createFileRoute('/api/connection-details')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const rawSearch = Object.fromEntries(url.searchParams.entries());

        const result = connectionDetailsSchema.safeParse(rawSearch);
        if (!result.success) {
          return Response.json(
            { error: 'Invalid search parameters', issues: result.error.issues },
            { status: 400 },
          );
        }
        const { roomName, participantName, metadata } = result.data;

        let randomParticipantPostfix = request.headers.get(COOKIE_KEY);
        console.log('user info', randomParticipantPostfix);

        if (!randomParticipantPostfix) {
          randomParticipantPostfix = randomString(4);
        }
        const participantToken = await createParticipantToken(
          {
            identity: `${participantName}__${randomParticipantPostfix}`,
            name: participantName,
            metadata,
          },
          roomName,
        );

        const data: ConnectionDetails = {
          serverUrl: LIVEKIT_URL,
          roomName,
          participantToken,
          participantName,
        };

        return new Response(JSON.stringify(data), {
          headers: {
            'Content-Type': 'application/json',
            'Set-Cookie': `${COOKIE_KEY}=${randomParticipantPostfix}; Path=/; HttpOnly; SameSite=Strict; Secure; Expires=${getCookieExpirationTime()}`,
          },
        });
      },
    },
  },
});

function createParticipantToken(
  userInfo: AccessTokenOptions,
  roomName: string,
) {
  const at = new AccessToken(API_KEY, API_SECRET, userInfo);
  at.ttl = '5m';
  const grant: VideoGrant = {
    room: roomName,
    roomJoin: true,
    canPublish: true,
    canPublishData: true,
    canSubscribe: true,
  };
  at.addGrant(grant);
  return at.toJwt();
}

function getCookieExpirationTime(): string {
  const now = new Date();
  const time = now.getTime();
  const expireTime = time + 60 * 120 * 1000;
  now.setTime(expireTime);
  return now.toUTCString();
}

export function randomString(length: number): string {
  let result = '';
  const characters = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const charactersLength = characters.length;
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
  }
  return result;
}
