import { defineStore } from "pinia";
import { io, type Socket } from "socket.io-client";
import { createRoom, fetchRoom, joinRoom, type RoomState } from "../lib/api";
import { useSessionStore } from "./session";

const SOCKET_URL = "http://127.0.0.1:3000";

interface RoomErrorPayload {
  code: string;
}

export const useRoomStore = defineStore("room", {
  state: () => ({
    room: null as RoomState | null,
    isBusy: false,
    error: "",
    socket: null as Socket | null
  }),
  actions: {
    async createRoom() {
      this.isBusy = true;
      this.error = "";

      try {
        const sessionStore = useSessionStore();
        const session = await sessionStore.ensureSession();
        const room = await createRoom({
          userId: session.userId,
          nickname: session.nickname
        });

        this.room = room;
        this.connectSocket();
        this.joinRoomChannel(room.roomId);
        return room;
      } catch (error) {
        this.error = getErrorMessage(error);
        throw error;
      } finally {
        this.isBusy = false;
      }
    },
    async enterRoom(roomId: string) {
      this.isBusy = true;
      this.error = "";

      try {
        const sessionStore = useSessionStore();
        const session = await sessionStore.ensureSession();
        const room = await joinRoom(roomId, {
          userId: session.userId,
          nickname: session.nickname
        });

        this.room = room;
        this.connectSocket();
        this.joinRoomChannel(room.roomId);
        return room;
      } catch (error) {
        this.error = getErrorMessage(error);
        throw error;
      } finally {
        this.isBusy = false;
      }
    },
    async hydrateRoom(roomId: string) {
      if (this.room?.roomId === roomId) {
        this.connectSocket();
        this.joinRoomChannel(roomId);
        return this.room;
      }

      this.isBusy = true;
      this.error = "";

      try {
        const sessionStore = useSessionStore();
        await sessionStore.ensureSession();
        const room = await fetchRoom(roomId, sessionStore.session?.userId);
        this.room = room;
        this.connectSocket();
        this.joinRoomChannel(roomId);
        return room;
      } catch (error) {
        this.error = getErrorMessage(error);
        throw error;
      } finally {
        this.isBusy = false;
      }
    },
    connectSocket() {
      if (this.socket) {
        return;
      }

      const socket = io(SOCKET_URL, {
        transports: ["websocket"]
      });

      socket.on("room:state", (room: RoomState) => {
        this.room = room;
      });

      socket.on("room:error", (payload: RoomErrorPayload) => {
        this.error = payload.code;
      });

      this.socket = socket;
    },
    joinRoomChannel(roomId: string) {
      const sessionStore = useSessionStore();
      const session = sessionStore.session;

      if (!session) {
        return;
      }

      this.socket?.emit("room:join", {
        roomId,
        userId: session.userId,
        nickname: session.nickname
      });
    },
    toggleReady() {
      const sessionStore = useSessionStore();
      const session = sessionStore.session;
      const room = this.room;

      if (!session || !room) {
        return;
      }

      const seat = room.seats.find((item) => item.player?.userId === session.userId);

      this.socket?.emit("room:ready", {
        roomId: room.roomId,
        userId: session.userId,
        ready: !seat?.ready
      });
    },
    startGame() {
      const sessionStore = useSessionStore();
      const session = sessionStore.session;
      const room = this.room;

      if (!session || !room) {
        return;
      }

      this.socket?.emit("room:start", {
        roomId: room.roomId,
        userId: session.userId
      });
    },
    discardTile(tile: string) {
      const sessionStore = useSessionStore();
      const session = sessionStore.session;
      const room = this.room;

      if (!session || !room?.game) {
        return;
      }

      this.socket?.emit("game:discard", {
        roomId: room.roomId,
        userId: session.userId,
        tile
      });
    },
    declareRiichi() {
      const sessionStore = useSessionStore();
      const session = sessionStore.session;
      const room = this.room;

      if (!session || !room?.game) {
        return;
      }

      this.socket?.emit("game:riichi", {
        roomId: room.roomId,
        userId: session.userId
      });
    },
    passResponse() {
      const sessionStore = useSessionStore();
      const session = sessionStore.session;
      const room = this.room;

      if (!session || !room?.game) {
        return;
      }

      this.socket?.emit("game:pass", {
        roomId: room.roomId,
        userId: session.userId
      });
    },
    callPon() {
      const sessionStore = useSessionStore();
      const session = sessionStore.session;
      const room = this.room;

      if (!session || !room?.game) {
        return;
      }

      this.socket?.emit("game:pon", {
        roomId: room.roomId,
        userId: session.userId
      });
    },
    callChi(consumeTiles: string[]) {
      const sessionStore = useSessionStore();
      const session = sessionStore.session;
      const room = this.room;

      if (!session || !room?.game) {
        return;
      }

      this.socket?.emit("game:chi", {
        roomId: room.roomId,
        userId: session.userId,
        consumeTiles
      });
    },
    callKan() {
      const sessionStore = useSessionStore();
      const session = sessionStore.session;
      const room = this.room;

      if (!session || !room?.game) {
        return;
      }

      this.socket?.emit("game:kan", {
        roomId: room.roomId,
        userId: session.userId
      });
    },
    callTsumo() {
      const sessionStore = useSessionStore();
      const session = sessionStore.session;
      const room = this.room;

      if (!session || !room?.game) {
        return;
      }

      this.socket?.emit("game:tsumo", {
        roomId: room.roomId,
        userId: session.userId
      });
    },
    callRon() {
      const sessionStore = useSessionStore();
      const session = sessionStore.session;
      const room = this.room;

      if (!session || !room?.game) {
        return;
      }

      this.socket?.emit("game:ron", {
        roomId: room.roomId,
        userId: session.userId
      });
    }
  }
});

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unknown error";
}
