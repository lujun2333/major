import type { Server } from "socket.io";

export function registerRoomSocket(io: Server) {
  io.on("connection", (socket) => {
    socket.emit("room:connected", {
      socketId: socket.id,
      message: "socket connected"
    });

    socket.on("room:join", ({ roomId, nickname }) => {
      socket.join(roomId);
      io.to(roomId).emit("room:state", {
        roomId,
        players: [
          {
            nickname: nickname ?? "Guest",
            ready: false
          }
        ]
      });
    });
  });
}
