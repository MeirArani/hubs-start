import express from 'express';
import { toNodeHandler } from 'srvx/node';
import type { AddressInfo } from 'node:net';
import type { NodeHttp1Handler } from 'srvx';
import io from './socket.server';
import { colyseusServer } from './colyseus-server';
import cors from "cors";

const DEVELOPMENT = process.env.NODE_ENV === 'development';
const PORT = Number.parseInt(process.env.PORT || '3000');

const app = express();
app.use(cors());

if (DEVELOPMENT) {
  const viteDevServer = await import('vite').then((vite) =>
    vite.createServer({
      server: { middlewareMode: true },
      appType: 'custom',
    }),
  );
  // @ts-ignore wrong middleware types (it seems)
  app.use(viteDevServer.middlewares);
  app.use(async (req, res, next) => {
    try {
      const { serverEntry } =
        await viteDevServer.ssrLoadModule('./src/server.ts');
      const handler = toNodeHandler(serverEntry.fetch) as NodeHttp1Handler;
      await handler(req, res);
    } catch (error) {
      if (typeof error === 'object' && error instanceof Error) {
        viteDevServer.ssrFixStacktrace(error);
      }
      next(error);
    }
  });
}

export const httpServer = app.listen(PORT, (error) => {
  if (error) {
    throw error;
  }
  console.log(
    `E2E app: http://0.0.0.0:${(httpServer.address() as AddressInfo).port}`,
  );
});

io.attach(httpServer);


// colyseusServer.transport.server = httpServer;
void colyseusServer.listen(2567, "0.0.0.0");
