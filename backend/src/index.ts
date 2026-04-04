import Fastify from "fastify";
import cors from "@fastify/cors";
import { Server } from "socket.io";
import { RoomService } from "./lib/room-service.js";
import { registerApiRoutes } from "./routes/api.js";
import { registerRoomSocket } from "./socket/room.js";

const app = Fastify({ logger: true });
const roomService = new RoomService();

await app.register(cors, {
  origin: true
});

registerApiRoutes(app, roomService);

const io = new Server(app.server, {
  cors: {
    origin: true
  }
});

registerRoomSocket(io, roomService);

const port = Number(process.env.PORT ?? 3000);

await app.ready();

await app.listen({
  port,
  host: "0.0.0.0"
});
