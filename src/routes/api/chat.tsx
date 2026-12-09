import { createFileRoute } from '@tanstack/react-router'
import { defineHooks } from 'crossws'
import { createStartHandler } from '@tanstack/react-start/server';

const hooks = defineHooks({
  upgrade(req) {
    console.log(`[ws] upgrading ${req.url}...`);
    return {
      // namespace: new URL(req.url).pathname
      headers: {},
    };
  },

  open(peer) {
    console.log(`[ws] open: ${peer}`);
    peer.send({user: "server", message: `Welcome ${peer}`});
  },

  message(peer, message) {
    console.log("[ws] message", peer, message);
  if (message.text().includes("ping")) {
        peer.send({ user: "server", message: "pong" });
      } else {
        peer.send({ user: peer.toString(), message: message.toString() });
      }
  },

  close(peer, details) {
    console.log("[ws] close", peer, details);
  },

  error(peer, error) {
    console.log("[ws] error", peer, error);
  },

  drain(peer) {
    // Send buffer drained after backpressure — safe to resume sending.
    // Pair with `peer.bufferedAmount`. Not all adapters emit this.
    console.log("[ws] drain", peer);
  },

  ping(peer, data) {
    // An application-level ping control frame arrived from the peer.
    // Not all adapters emit this.
    console.log("[ws] ping", peer, data);
  },

  pong(peer, data) {
    // An application-level pong control frame arrived from the peer,
    // typically in reply to `peer.ping()`. Not all adapters emit this.
    console.log("[ws] pong", peer, data);
  },
});
export const Route = createFileRoute('/api/chat')({
    server: {
        handlers: {
            GET: async ({}) => {
                return Object.assign(
                    new Response("Websocket upgrade is required.", {
                        status: 426,
                    }),
                    {crossws: hooks}
                )
            }
        }
    }
})

