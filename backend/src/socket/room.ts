import type { Server } from "socket.io";
import type { RoomService } from "../lib/room-service.js";
import type { TileCode } from "../lib/game-engine.js";

export function registerRoomSocket(io: Server, roomService: RoomService) {
  const socketUsers = new Map<string, string>();

  function broadcastRoomState(roomId: string) {
    const sockets = io.sockets.adapter.rooms.get(roomId);

    if (!sockets) {
      return;
    }

    for (const socketId of sockets) {
      const userId = socketUsers.get(socketId);
      const socket = io.sockets.sockets.get(socketId);

      if (!socket) {
        continue;
      }

      socket.emit("room:state", roomService.projectRoom(roomId, userId));
    }
  }

  io.on("connection", (socket) => {
    socket.emit("room:connected", {
      socketId: socket.id,
      message: "socket connected"
    });

    socket.on("room:join", ({ roomId, userId, nickname }) => {
      try {
        roomService.joinRoom(roomId, {
          userId,
          nickname
        });

        socketUsers.set(socket.id, userId);
        socket.join(roomId);
        broadcastRoomState(roomId);
      } catch (error) {
        socket.emit("room:error", {
          code: error instanceof Error ? error.message : "UNKNOWN_ERROR"
        });
      }
    });

    socket.on("room:ready", ({ roomId, userId, ready }) => {
      try {
        roomService.setReady(roomId, userId, Boolean(ready));
        broadcastRoomState(roomId);
      } catch (error) {
        socket.emit("room:error", {
          code: error instanceof Error ? error.message : "UNKNOWN_ERROR"
        });
      }
    });

    socket.on("room:start", ({ roomId, userId }) => {
      try {
        roomService.startGame(roomId, userId);
        broadcastRoomState(roomId);
      } catch (error) {
        socket.emit("room:error", {
          code: error instanceof Error ? error.message : "UNKNOWN_ERROR"
        });
      }
    });

    socket.on("game:discard", ({ roomId, userId, tile }: { roomId: string; userId: string; tile: TileCode }) => {
      try {
        roomService.discard(roomId, userId, tile);
        broadcastRoomState(roomId);
      } catch (error) {
        socket.emit("room:error", {
          code: error instanceof Error ? error.message : "UNKNOWN_ERROR"
        });
      }
    });

    socket.on("game:riichi", ({ roomId, userId }: { roomId: string; userId: string }) => {
      try {
        roomService.riichi(roomId, userId);
        broadcastRoomState(roomId);
      } catch (error) {
        socket.emit("room:error", {
          code: error instanceof Error ? error.message : "UNKNOWN_ERROR"
        });
      }
    });

    socket.on("game:pass", ({ roomId, userId }: { roomId: string; userId: string }) => {
      try {
        roomService.pass(roomId, userId);
        broadcastRoomState(roomId);
      } catch (error) {
        socket.emit("room:error", {
          code: error instanceof Error ? error.message : "UNKNOWN_ERROR"
        });
      }
    });

    socket.on("game:pon", ({ roomId, userId }: { roomId: string; userId: string }) => {
      try {
        roomService.pon(roomId, userId);
        broadcastRoomState(roomId);
      } catch (error) {
        socket.emit("room:error", {
          code: error instanceof Error ? error.message : "UNKNOWN_ERROR"
        });
      }
    });

    socket.on(
      "game:chi",
      ({
        roomId,
        userId,
        consumeTiles
      }: {
        roomId: string;
        userId: string;
        consumeTiles: TileCode[];
      }) => {
        try {
          roomService.chi(roomId, userId, consumeTiles);
          broadcastRoomState(roomId);
        } catch (error) {
          socket.emit("room:error", {
            code: error instanceof Error ? error.message : "UNKNOWN_ERROR"
          });
        }
      }
    );

    socket.on("game:kan", ({ roomId, userId }: { roomId: string; userId: string }) => {
      try {
        roomService.kan(roomId, userId);
        broadcastRoomState(roomId);
      } catch (error) {
        socket.emit("room:error", {
          code: error instanceof Error ? error.message : "UNKNOWN_ERROR"
        });
      }
    });

    socket.on("game:tsumo", ({ roomId, userId }: { roomId: string; userId: string }) => {
      try {
        roomService.tsumo(roomId, userId);
        broadcastRoomState(roomId);
      } catch (error) {
        socket.emit("room:error", {
          code: error instanceof Error ? error.message : "UNKNOWN_ERROR"
        });
      }
    });

    socket.on("game:ron", ({ roomId, userId }: { roomId: string; userId: string }) => {
      try {
        roomService.ron(roomId, userId);
        broadcastRoomState(roomId);
      } catch (error) {
        socket.emit("room:error", {
          code: error instanceof Error ? error.message : "UNKNOWN_ERROR"
        });
      }
    });

    socket.on("disconnect", () => {
      socketUsers.delete(socket.id);
    });
  });
}
