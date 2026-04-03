import Fastify from "fastify";
import cors from "@fastify/cors";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { registerHealthRoutes } from "./routes/health.js";
import { registerRoomSocket } from "./socket/room.js";

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: true
});

registerHealthRoutes(app);

const httpServer = createServer(app.server);
const io = new Server(httpServer, {
  cors: {
    origin: true
  }
});

registerRoomSocket(io);

const port = Number(process.env.PORT ?? 3000);

await app.ready();

httpServer.listen(port, () => {
  app.log.info(`HTTP and Socket server listening on ${port}`);
});
