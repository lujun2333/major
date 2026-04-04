export interface GuestSession {
  userId: string;
  nickname: string;
  token: string;
}

export type SeatPosition = "east" | "south" | "west" | "north";

export interface RoomSeat {
  position: SeatPosition;
  player?: {
    userId: string;
    nickname: string;
  };
  ready: boolean;
}

export interface RoomState {
  roomId: string;
  ownerUserId: string;
  status: "waiting" | "playing";
  seats: RoomSeat[];
  game?: {
    phase: "turn_action" | "response_window" | "round_end";
    roundWind: "east";
    dealerPosition: SeatPosition;
    turnPosition: SeatPosition;
    wallCount: number;
    message: string;
    viewerHand: string[];
    canDiscard: boolean;
    availableResponses: Array<{
      type: "chi" | "pon" | "kan" | "ron";
      tile: string;
      consumeTiles?: string[];
    }>;
    availableSelfActions: Array<{
      type: "tsumo" | "riichi";
    }>;
    roundResult?: {
      winnerUserId: string;
      winnerPosition: SeatPosition;
      winType: "tsumo" | "ron";
      winningTile: string;
      handShape: "standard" | "chiitoitsu";
      yaku: Array<{
        code:
          | "menzen_tsumo"
          | "riichi"
          | "ippatsu"
          | "pinfu"
          | "tanyao"
          | "toitoi"
          | "chiitoitsu"
          | "yakuhai_haku"
          | "yakuhai_hatsu"
          | "yakuhai_chun"
          | "yakuhai_seat_wind"
          | "yakuhai_round_wind";
        name: string;
        han: number;
      }>;
      totalHan: number;
    };
    seats: Array<{
      position: SeatPosition;
      userId?: string;
      nickname?: string;
      handTileCount: number;
      riichiDeclared?: boolean;
      discards: string[];
      melds: Array<{
        type: "chi" | "pon" | "kan";
        tiles: string[];
      }>;
    }>;
  };
}

export interface DebugRoomView {
  userId: string;
  nickname: string;
  position: SeatPosition;
  room: RoomState;
}

export interface DebugRoomSnapshot {
  roomId: string;
  players: Array<{
    userId: string;
    nickname: string;
    position: SeatPosition;
  }>;
  views: DebugRoomView[];
}

const API_BASE_URL = "http://127.0.0.1:3000";

async function request<T>(path: string, init?: RequestInit) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    }
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Request failed: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export function createGuestSession(nickname?: string) {
  return request<GuestSession>("/api/auth/guest", {
    method: "POST",
    body: JSON.stringify({
      nickname
    })
  });
}

export function createRoom(payload: { userId: string; nickname: string }) {
  return request<RoomState>("/api/rooms", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function joinRoom(roomId: string, payload: { userId: string; nickname: string }) {
  return request<RoomState>(`/api/rooms/${roomId}/join`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function fetchRoom(roomId: string, userId?: string) {
  const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
  return request<RoomState>(`/api/rooms/${roomId}${query}`);
}

export function bootstrapDebugGame() {
  return request<DebugRoomSnapshot>("/api/debug/bootstrap-game", {
    method: "POST",
    body: JSON.stringify({})
  });
}

export function fetchDebugViews(roomId: string) {
  return request<DebugRoomSnapshot>(`/api/debug/rooms/${roomId}/views`);
}

export function debugDiscard(roomId: string, payload: { userId: string; tile: string }) {
  return request<DebugRoomSnapshot>(`/api/debug/rooms/${roomId}/discard`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function debugPass(roomId: string, payload: { userId: string }) {
  return request<DebugRoomSnapshot>(`/api/debug/rooms/${roomId}/pass`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function debugPon(roomId: string, payload: { userId: string }) {
  return request<DebugRoomSnapshot>(`/api/debug/rooms/${roomId}/pon`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function debugKan(roomId: string, payload: { userId: string }) {
  return request<DebugRoomSnapshot>(`/api/debug/rooms/${roomId}/kan`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function debugChi(
  roomId: string,
  payload: { userId: string; consumeTiles: string[] }
) {
  return request<DebugRoomSnapshot>(`/api/debug/rooms/${roomId}/chi`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function debugPreset(roomId: string, payload: { preset: "tsumo" | "ron" | "riichi" }) {
  return request<DebugRoomSnapshot>(`/api/debug/rooms/${roomId}/preset`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function debugRiichi(roomId: string, payload: { userId: string }) {
  return request<DebugRoomSnapshot>(`/api/debug/rooms/${roomId}/riichi`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function debugTsumo(roomId: string, payload: { userId: string }) {
  return request<DebugRoomSnapshot>(`/api/debug/rooms/${roomId}/tsumo`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function debugRon(roomId: string, payload: { userId: string }) {
  return request<DebugRoomSnapshot>(`/api/debug/rooms/${roomId}/ron`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}
