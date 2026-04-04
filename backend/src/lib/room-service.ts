import {
  callChi,
  callKan,
  callPon,
  createInitialGameState,
  declareRiichi,
  declareRon,
  declareTsumo,
  discardTile,
  getAvailableResponses,
  getAvailableSelfActions,
  passResponse,
  type InternalGameState,
  type SeatPosition,
  type TileCode
} from "./game-engine.js";

interface PlayerSummary {
  userId: string;
  nickname: string;
}

interface RoomSeat {
  position: SeatPosition;
  player?: PlayerSummary;
  ready: boolean;
}

interface InternalRoomState {
  roomId: string;
  ownerUserId: string;
  status: "waiting" | "playing";
  seats: RoomSeat[];
  game?: InternalGameState;
}

interface GameSeatSnapshot {
  position: SeatPosition;
  userId?: string;
  nickname?: string;
  handTileCount: number;
  riichiDeclared?: boolean;
  discards: TileCode[];
  melds: Array<{
    type: "chi" | "pon" | "kan";
    tiles: TileCode[];
  }>;
}

interface PublicGameState {
  phase: "turn_action" | "response_window" | "round_end";
  roundWind: "east";
  dealerPosition: SeatPosition;
  turnPosition: SeatPosition;
  wallCount: number;
  message: string;
  viewerHand: TileCode[];
  canDiscard: boolean;
  availableResponses: Array<{
    type: "chi" | "pon" | "kan" | "ron";
    tile: TileCode;
    consumeTiles?: TileCode[];
  }>;
  availableSelfActions: Array<{
    type: "tsumo" | "riichi";
  }>;
  roundResult?: {
    winnerUserId: string;
    winnerPosition: SeatPosition;
    winType: "tsumo" | "ron";
    winningTile: TileCode;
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
  seats: GameSeatSnapshot[];
}

export interface RoomState {
  roomId: string;
  ownerUserId: string;
  status: "waiting" | "playing";
  seats: RoomSeat[];
  game?: PublicGameState;
}

const SEAT_ORDER: SeatPosition[] = ["east", "south", "west", "north"];

function createEmptySeats(): RoomSeat[] {
  return SEAT_ORDER.map((position) => ({
    position,
    ready: false
  }));
}

function createRoomId() {
  return `R${Math.floor(10000 + Math.random() * 90000)}`;
}

function normalizeNickname(nickname: string) {
  return nickname.trim() || "Guest";
}

export class RoomService {
  readonly rooms = new Map<string, InternalRoomState>();

  createGuest(nickname?: string) {
    const userNumber = Math.floor(1000 + Math.random() * 9000);
    const fallbackNickname = `Guest_${userNumber}`;

    return {
      userId: `u_${Date.now()}_${userNumber}`,
      nickname: normalizeNickname(nickname ?? fallbackNickname),
      token: `dev-token-${Date.now()}-${userNumber}`
    };
  }

  createDebugGame() {
    const players = ["东家测试", "南家测试", "西家测试", "北家测试"].map((name) =>
      this.createGuest(name)
    );

    const room = this.createRoom({
      userId: players[0].userId,
      nickname: players[0].nickname
    });

    for (let index = 1; index < players.length; index += 1) {
      this.joinRoom(room.roomId, {
        userId: players[index].userId,
        nickname: players[index].nickname
      });
    }

    for (const player of players) {
      this.setReady(room.roomId, player.userId, true);
    }

    this.startGame(room.roomId, players[0].userId);

    return {
      roomId: room.roomId,
      players: this.listRoomPlayers(room.roomId),
      views: this.getDebugViews(room.roomId)
    };
  }

  applyDebugPreset(roomId: string, preset: "tsumo" | "ron" | "riichi") {
    const room = this.requireRoom(roomId);

    if (!room.game) {
      throw new Error("GAME_NOT_FOUND");
    }

    const eastSeat = room.game.seats.find((seat) => seat.position === "east");
    const southSeat = room.game.seats.find((seat) => seat.position === "south");
    const westSeat = room.game.seats.find((seat) => seat.position === "west");
    const northSeat = room.game.seats.find((seat) => seat.position === "north");

    if (!eastSeat || !southSeat || !westSeat || !northSeat) {
      throw new Error("SEAT_NOT_FOUND");
    }

    for (const seat of [eastSeat, southSeat, westSeat, northSeat]) {
      seat.discards = [];
      seat.melds = [];
      seat.riichi = undefined;
    }

    room.game.roundResult = undefined;
    room.game.responseWindow = undefined;
    room.game.lastDiscard = undefined;

    if (preset === "riichi") {
      room.game.wall = ["1s", "2s", "3s", "4s", "5s"];
      eastSeat.hand = [
        "2m", "3m", "4m",
        "2p", "3p", "4p",
        "4s", "5s", "6s",
        "6s", "7s", "8s",
        "5p", "9m"
      ];
      southSeat.hand = [
        "1m", "1m", "1m",
        "2m", "2m", "2m",
        "3p", "3p", "4p", "4p",
        "5p", "6z", "6z"
      ];
      westSeat.hand = ["1s","1s","2s","2s","3s","3s","4s","4s","5s","5s","6s","6s","7s"];
      northSeat.hand = ["1z","1z","2z","2z","3z","3z","4z","4z","5z","5z","6z","7z","7z"];
      room.game.turnPosition = "east";
      room.game.phase = "turn_action";
      room.game.message = "Debug preset loaded: east can declare riichi and ron on 5p.";
      return this.getDebugViews(roomId);
    }

    room.game.wall = ["9s", "8s", "7s", "6s", "5s"];
    if (preset === "tsumo") {
      eastSeat.hand = [
        "1m", "1m", "1m",
        "2m", "3m", "4m",
        "2p", "3p", "4p",
        "3s", "4s", "5s",
        "6z", "6z"
      ];
      southSeat.hand = ["1p","1p","2p","2p","3p","3p","4p","4p","5p","5p","6p","6p","7p"];
      westSeat.hand = ["1s","1s","2s","2s","3s","3s","4s","4s","5s","5s","6s","6s","7s"];
      northSeat.hand = ["1z","1z","2z","2z","3z","3z","4z","4z","5z","5z","6z","7z","7z"];
      room.game.turnPosition = "east";
      room.game.phase = "turn_action";
      room.game.message = "Debug preset loaded: east can tsumo.";
      return this.getDebugViews(roomId);
    }

    eastSeat.hand = [
      "8s", "1m", "1m",
      "2p", "3p", "4p",
      "5p", "6p", "7p",
      "3s", "4s", "5s",
      "6z"
    ];
    southSeat.hand = [
      "2m", "3m", "4m",
      "3m", "4m", "5m",
      "4p", "5p", "6p",
      "6s", "7s",
      "2p", "2p"
    ];
    westSeat.hand = ["1s","1s","2s","2s","3s","3s","4s","4s","5s","5s","6s","6s","7s"];
    northSeat.hand = ["1z","1z","2z","2z","3z","3z","4z","4z","5z","5z","6z","7z","7z"];
    room.game.turnPosition = "east";
    room.game.phase = "turn_action";
    room.game.message = "Debug preset loaded: south can ron on 8s.";
    return this.getDebugViews(roomId);
  }

  createRoom(owner: PlayerSummary) {
    let roomId = createRoomId();

    while (this.rooms.has(roomId)) {
      roomId = createRoomId();
    }

    const seats = createEmptySeats();
    seats[0] = {
      position: "east",
      player: {
        userId: owner.userId,
        nickname: normalizeNickname(owner.nickname)
      },
      ready: false
    };

    const room: InternalRoomState = {
      roomId,
      ownerUserId: owner.userId,
      status: "waiting",
      seats
    };

    this.rooms.set(roomId, room);
    return this.projectRoom(roomId, owner.userId);
  }

  getRoom(roomId: string, userId?: string) {
    const room = this.rooms.get(roomId);

    if (!room) {
      return undefined;
    }

    return this.projectRoom(roomId, userId);
  }

  joinRoom(roomId: string, player: PlayerSummary) {
    const room = this.requireRoom(roomId);

    const existingSeat = room.seats.find(
      (seat) => seat.player?.userId === player.userId
    );

    if (existingSeat) {
      existingSeat.player = {
        userId: player.userId,
        nickname: normalizeNickname(player.nickname)
      };
      return this.projectRoom(roomId, player.userId);
    }

    const emptySeat = room.seats.find((seat) => !seat.player);

    if (!emptySeat) {
      throw new Error("ROOM_FULL");
    }

    emptySeat.player = {
      userId: player.userId,
      nickname: normalizeNickname(player.nickname)
    };
    emptySeat.ready = false;

    return this.projectRoom(roomId, player.userId);
  }

  setReady(roomId: string, userId: string, ready: boolean) {
    const room = this.requireRoom(roomId);

    if (room.status !== "waiting") {
      throw new Error("GAME_ALREADY_STARTED");
    }

    const seat = room.seats.find((item) => item.player?.userId === userId);

    if (!seat) {
      throw new Error("PLAYER_NOT_IN_ROOM");
    }

    seat.ready = ready;
    return this.projectRoom(roomId, userId);
  }

  startGame(roomId: string, userId: string) {
    const room = this.requireRoom(roomId);

    if (room.ownerUserId !== userId) {
      throw new Error("ONLY_OWNER_CAN_START");
    }

    if (room.status === "playing") {
      throw new Error("GAME_ALREADY_STARTED");
    }

    const occupiedSeats = room.seats.filter((seat) => seat.player);

    if (occupiedSeats.length !== 4) {
      throw new Error("ROOM_NOT_READY_TO_START");
    }

    const allReady = occupiedSeats.every((seat) => seat.ready);

    if (!allReady) {
      throw new Error("ROOM_NOT_READY_TO_START");
    }

    room.status = "playing";
    room.game = createInitialGameState(
      occupiedSeats.map((seat) => ({
        position: seat.position,
        userId: seat.player!.userId,
        nickname: seat.player!.nickname
      }))
    );

    return this.projectRoom(roomId, userId);
  }

  discard(roomId: string, userId: string, tile: TileCode) {
    const room = this.requireRoom(roomId);

    if (!room.game) {
      throw new Error("GAME_NOT_FOUND");
    }

    discardTile(room.game, userId, tile);
    return this.projectRoom(roomId, userId);
  }

  pass(roomId: string, userId: string) {
    const room = this.requireRoom(roomId);

    if (!room.game) {
      throw new Error("GAME_NOT_FOUND");
    }

    passResponse(room.game, userId);
    return this.projectRoom(roomId, userId);
  }

  pon(roomId: string, userId: string) {
    const room = this.requireRoom(roomId);

    if (!room.game) {
      throw new Error("GAME_NOT_FOUND");
    }

    callPon(room.game, userId);
    return this.projectRoom(roomId, userId);
  }

  chi(roomId: string, userId: string, consumeTiles: TileCode[]) {
    const room = this.requireRoom(roomId);

    if (!room.game) {
      throw new Error("GAME_NOT_FOUND");
    }

    callChi(room.game, userId, consumeTiles);
    return this.projectRoom(roomId, userId);
  }

  kan(roomId: string, userId: string) {
    const room = this.requireRoom(roomId);

    if (!room.game) {
      throw new Error("GAME_NOT_FOUND");
    }

    callKan(room.game, userId);
    return this.projectRoom(roomId, userId);
  }

  riichi(roomId: string, userId: string) {
    const room = this.requireRoom(roomId);

    if (!room.game) {
      throw new Error("GAME_NOT_FOUND");
    }

    declareRiichi(room.game, userId);
    return this.projectRoom(roomId, userId);
  }

  tsumo(roomId: string, userId: string) {
    const room = this.requireRoom(roomId);

    if (!room.game) {
      throw new Error("GAME_NOT_FOUND");
    }

    declareTsumo(room.game, userId);
    return this.projectRoom(roomId, userId);
  }

  ron(roomId: string, userId: string) {
    const room = this.requireRoom(roomId);

    if (!room.game) {
      throw new Error("GAME_NOT_FOUND");
    }

    declareRon(room.game, userId);
    return this.projectRoom(roomId, userId);
  }

  projectRoom(roomId: string, viewerUserId?: string): RoomState {
    const room = this.requireRoom(roomId);
    const viewerSeat = room.seats.find((seat) => seat.player?.userId === viewerUserId);
    const viewerPosition = viewerSeat?.position;
    const viewerGameSeat = room.game?.seats.find((seat) => seat.userId === viewerUserId);

    return {
      roomId: room.roomId,
      ownerUserId: room.ownerUserId,
      status: room.status,
      seats: room.seats.map((seat) => ({
        position: seat.position,
        player: seat.player,
        ready: seat.ready
      })),
      game: room.game
        ? {
            phase: room.game.phase,
            roundWind: room.game.roundWind,
            dealerPosition: room.game.dealerPosition,
            turnPosition: room.game.turnPosition,
            wallCount: room.game.wall.length,
            message: room.game.message,
            viewerHand: viewerGameSeat ? [...viewerGameSeat.hand] : [],
            canDiscard:
              room.game.phase === "turn_action" &&
              Boolean(viewerPosition) &&
              room.game.turnPosition === viewerPosition,
            availableResponses: getAvailableResponses(room.game, viewerUserId),
            availableSelfActions: getAvailableSelfActions(room.game, viewerUserId),
            roundResult: room.game.roundResult,
            seats: room.game.seats.map((seat) => ({
              position: seat.position,
              userId: seat.userId,
              nickname: seat.nickname,
              handTileCount: seat.hand.length,
              riichiDeclared: Boolean(seat.riichi?.declared),
              discards: [...seat.discards],
              melds: seat.melds.map((meld) => ({
                type: meld.type,
                tiles: [...meld.tiles]
              }))
            }))
          }
        : undefined
    };
  }

  listRoomPlayers(roomId: string) {
    const room = this.requireRoom(roomId);

    return room.seats
      .filter((seat) => seat.player)
      .map((seat) => ({
        position: seat.position,
        userId: seat.player!.userId,
        nickname: seat.player!.nickname
      }));
  }

  getDebugViews(roomId: string) {
    return this.listRoomPlayers(roomId).map((player) => ({
      userId: player.userId,
      nickname: player.nickname,
      position: player.position,
      room: this.projectRoom(roomId, player.userId)
    }));
  }

  private requireRoom(roomId: string) {
    const room = this.rooms.get(roomId);

    if (!room) {
      throw new Error("ROOM_NOT_FOUND");
    }

    return room;
  }
}
