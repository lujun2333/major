import type { FastifyInstance } from "fastify";
import type { RoomService } from "../lib/room-service.js";
import type { TileCode } from "../lib/game-engine.js";

interface JoinRoomBody {
  userId: string;
  nickname: string;
}

interface CreateRoomBody extends JoinRoomBody {
  ruleSet?: string;
}

export function registerApiRoutes(app: FastifyInstance, roomService: RoomService) {
  app.get("/health", async () => {
    return {
      ok: true,
      service: "backend"
    };
  });

  app.post<{ Body: { nickname?: string } }>("/api/auth/guest", async (request) => {
    return roomService.createGuest(request.body?.nickname);
  });

  app.post<{ Body: CreateRoomBody }>("/api/rooms", async (request, reply) => {
    const { userId, nickname } = request.body;

    if (!userId || !nickname) {
      return reply.code(400).send({
        code: "INVALID_USER",
        message: "userId and nickname are required"
      });
    }

    return roomService.createRoom({ userId, nickname });
  });

  app.get<{ Params: { roomId: string }; Querystring: { userId?: string } }>(
    "/api/rooms/:roomId",
    async (request, reply) => {
      const room = roomService.getRoom(request.params.roomId, request.query.userId);

      if (!room) {
        return reply.code(404).send({
          code: "ROOM_NOT_FOUND",
          message: "Room not found"
        });
      }

      return room;
    }
  );

  app.post<{ Params: { roomId: string }; Body: JoinRoomBody }>(
    "/api/rooms/:roomId/join",
    async (request, reply) => {
      const { userId, nickname } = request.body;

      if (!userId || !nickname) {
        return reply.code(400).send({
          code: "INVALID_USER",
          message: "userId and nickname are required"
        });
      }

      try {
        return roomService.joinRoom(request.params.roomId, {
          userId,
          nickname
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
        const statusCode = message === "ROOM_NOT_FOUND" ? 404 : 409;

        return reply.code(statusCode).send({
          code: message,
          message
        });
      }
    }
  );

  app.post("/api/debug/bootstrap-game", async () => {
    return roomService.createDebugGame();
  });

  app.post<{
    Params: { roomId: string };
    Body: { preset: "tsumo" | "ron" | "riichi" };
  }>("/api/debug/rooms/:roomId/preset", async (request, reply) => {
    try {
      return {
        roomId: request.params.roomId,
        views: roomService.applyDebugPreset(request.params.roomId, request.body.preset)
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
      return reply.code(409).send({ code: message, message });
    }
  });

  app.get<{ Params: { roomId: string } }>("/api/debug/rooms/:roomId/views", async (request, reply) => {
    try {
      return {
        roomId: request.params.roomId,
        players: roomService.listRoomPlayers(request.params.roomId),
        views: roomService.getDebugViews(request.params.roomId)
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
      return reply.code(404).send({
        code: message,
        message
      });
    }
  });

  app.post<{
    Params: { roomId: string };
    Body: { userId: string; tile: TileCode };
  }>("/api/debug/rooms/:roomId/discard", async (request, reply) => {
    try {
      roomService.discard(request.params.roomId, request.body.userId, request.body.tile);
      return {
        roomId: request.params.roomId,
        views: roomService.getDebugViews(request.params.roomId)
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
      return reply.code(409).send({ code: message, message });
    }
  });

  app.post<{
    Params: { roomId: string };
    Body: { userId: string };
  }>("/api/debug/rooms/:roomId/pass", async (request, reply) => {
    try {
      roomService.pass(request.params.roomId, request.body.userId);
      return {
        roomId: request.params.roomId,
        views: roomService.getDebugViews(request.params.roomId)
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
      return reply.code(409).send({ code: message, message });
    }
  });

  app.post<{
    Params: { roomId: string };
    Body: { userId: string };
  }>("/api/debug/rooms/:roomId/pon", async (request, reply) => {
    try {
      roomService.pon(request.params.roomId, request.body.userId);
      return {
        roomId: request.params.roomId,
        views: roomService.getDebugViews(request.params.roomId)
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
      return reply.code(409).send({ code: message, message });
    }
  });

  app.post<{
    Params: { roomId: string };
    Body: { userId: string };
  }>("/api/debug/rooms/:roomId/kan", async (request, reply) => {
    try {
      roomService.kan(request.params.roomId, request.body.userId);
      return {
        roomId: request.params.roomId,
        views: roomService.getDebugViews(request.params.roomId)
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
      return reply.code(409).send({ code: message, message });
    }
  });

  app.post<{
    Params: { roomId: string };
    Body: { userId: string; consumeTiles: TileCode[] };
  }>("/api/debug/rooms/:roomId/chi", async (request, reply) => {
    try {
      roomService.chi(
        request.params.roomId,
        request.body.userId,
        request.body.consumeTiles
      );
      return {
        roomId: request.params.roomId,
        views: roomService.getDebugViews(request.params.roomId)
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
      return reply.code(409).send({ code: message, message });
    }
  });

  app.post<{
    Params: { roomId: string };
    Body: { userId: string };
  }>("/api/debug/rooms/:roomId/riichi", async (request, reply) => {
    try {
      roomService.riichi(request.params.roomId, request.body.userId);
      return {
        roomId: request.params.roomId,
        views: roomService.getDebugViews(request.params.roomId)
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
      return reply.code(409).send({ code: message, message });
    }
  });

  app.post<{
    Params: { roomId: string };
    Body: { userId: string };
  }>("/api/debug/rooms/:roomId/tsumo", async (request, reply) => {
    try {
      roomService.tsumo(request.params.roomId, request.body.userId);
      return {
        roomId: request.params.roomId,
        views: roomService.getDebugViews(request.params.roomId)
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
      return reply.code(409).send({ code: message, message });
    }
  });

  app.post<{
    Params: { roomId: string };
    Body: { userId: string };
  }>("/api/debug/rooms/:roomId/ron", async (request, reply) => {
    try {
      roomService.ron(request.params.roomId, request.body.userId);
      return {
        roomId: request.params.roomId,
        views: roomService.getDebugViews(request.params.roomId)
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN_ERROR";
      return reply.code(409).send({ code: message, message });
    }
  });
}
