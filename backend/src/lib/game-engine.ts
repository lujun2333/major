export type SeatPosition = "east" | "south" | "west" | "north";
export type TileCode =
  | `${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9}m`
  | `${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9}p`
  | `${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9}s`
  | `${1 | 2 | 3 | 4 | 5 | 6 | 7}z`;

type MeldType = "chi" | "pon" | "kan";
type WinType = "tsumo" | "ron";
type HandShape = "standard" | "chiitoitsu";
type YakuCode =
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
type ConcealedSetType = "sequence" | "triplet";

interface PlayerSeatInput {
  position: SeatPosition;
  userId: string;
  nickname: string;
}

interface RiichiState {
  declared: boolean;
  ippatsuEligible: boolean;
  pendingDiscard: boolean;
}

export interface InternalMeld {
  type: MeldType;
  tiles: TileCode[];
  calledTile: TileCode;
  fromPosition: SeatPosition;
}

export interface InternalGameSeat {
  position: SeatPosition;
  userId: string;
  nickname: string;
  hand: TileCode[];
  discards: TileCode[];
  melds: InternalMeld[];
  riichi?: RiichiState;
}

export interface RoundYaku {
  code: YakuCode;
  name: string;
  han: number;
}

interface ConcealedSet {
  type: ConcealedSetType;
  tiles: TileCode[];
}

interface StandardHandPattern {
  pair: TileCode;
  concealedSets: ConcealedSet[];
}

type HandAnalysis =
  | {
      handShape: "standard";
      pattern: StandardHandPattern;
    }
  | {
      handShape: "chiitoitsu";
    };

export type ResponseOption =
  | {
      type: "chi";
      tile: TileCode;
      consumeTiles: TileCode[];
    }
  | {
      type: "pon" | "kan" | "ron";
      tile: TileCode;
    };

export type SelfAction =
  | {
      type: "tsumo";
    }
  | {
      type: "riichi";
    };

interface ResponseWindowState {
  targetPosition: SeatPosition;
  options: ResponseOption[];
}

export interface RoundResult {
  winnerUserId: string;
  winnerPosition: SeatPosition;
  winType: WinType;
  winningTile: TileCode;
  handShape: HandShape;
  yaku: RoundYaku[];
  totalHan: number;
}

export interface InternalGameState {
  phase: "turn_action" | "response_window" | "round_end";
  roundWind: "east";
  dealerPosition: SeatPosition;
  turnPosition: SeatPosition;
  wall: TileCode[];
  message: string;
  seats: InternalGameSeat[];
  lastDiscard?: {
    tile: TileCode;
    byPosition: SeatPosition;
  };
  responseWindow?: ResponseWindowState;
  roundResult?: RoundResult;
}

const TURN_ORDER: SeatPosition[] = ["east", "south", "west", "north"];
const ALL_TILE_TYPES = createTileTypeList();

export function createInitialGameState(players: PlayerSeatInput[]): InternalGameState {
  const wall = createShuffledWall();
  const seats = players.map((player) => ({
    position: player.position,
    userId: player.userId,
    nickname: player.nickname,
    hand: [] as TileCode[],
    discards: [] as TileCode[],
    melds: [] as InternalMeld[]
  }));

  for (let round = 0; round < 3; round += 1) {
    for (const seat of seats) {
      seat.hand.push(...drawTiles(wall, 4));
    }
  }

  for (const seat of seats) {
    seat.hand.push(...drawTiles(wall, 1));
  }

  const eastSeat = seats.find((seat) => seat.position === "east");

  if (!eastSeat) {
    throw new Error("EAST_SEAT_MISSING");
  }

  eastSeat.hand.push(...drawTiles(wall, 1));

  for (const seat of seats) {
    seat.hand.sort(compareTile);
  }

  return {
    phase: "turn_action",
    roundWind: "east",
    dealerPosition: "east",
    turnPosition: "east",
    wall,
    message: "Initial dealing complete. East seat will act first.",
    seats
  };
}

export function discardTile(game: InternalGameState, actingUserId: string, tile: TileCode) {
  if (game.phase !== "turn_action") {
    throw new Error("ROUND_NOT_ACTIVE");
  }

  const currentSeat = game.seats.find((seat) => seat.position === game.turnPosition);

  if (!currentSeat || currentSeat.userId !== actingUserId) {
    throw new Error("NOT_YOUR_TURN");
  }

  removeTileFromHand(currentSeat.hand, tile);
  currentSeat.discards.push(tile);
  updateRiichiStateAfterDiscard(currentSeat);
  game.lastDiscard = {
    tile,
    byPosition: currentSeat.position
  };

  const responseWindow = selectResponseWindow(game, currentSeat.position, tile);

  if (responseWindow) {
    game.phase = "response_window";
    game.responseWindow = responseWindow;
    game.message = `${getSeatByPosition(game, responseWindow.targetPosition).nickname} may respond to ${tile}.`;
    return game;
  }

  return proceedToNextTurn(game, currentSeat.position);
}

export function declareRiichi(game: InternalGameState, actingUserId: string) {
  if (game.phase !== "turn_action") {
    throw new Error("ROUND_NOT_ACTIVE");
  }

  const seat = game.seats.find((item) => item.userId === actingUserId);

  if (!seat || seat.position !== game.turnPosition) {
    throw new Error("NOT_YOUR_TURN");
  }

  if (!canDeclareRiichi(seat)) {
    throw new Error("RIICHI_NOT_ALLOWED");
  }

  seat.riichi = {
    declared: true,
    ippatsuEligible: true,
    pendingDiscard: true
  };
  game.message = `${seat.nickname} declared riichi and must now discard.`;
  return game;
}

export function passResponse(game: InternalGameState, actingUserId: string) {
  const responder = requireResponseSeat(game, actingUserId);
  game.responseWindow = undefined;
  game.phase = "turn_action";
  return proceedToNextTurn(game, game.lastDiscard!.byPosition, `${responder.nickname} passed.`);
}

export function callPon(game: InternalGameState, actingUserId: string) {
  const responder = requireResponseSeat(game, actingUserId);
  const response = requireResponseOption(game, "pon");
  const calledTile = response.tile;

  removeTileFromHand(responder.hand, calledTile);
  removeTileFromHand(responder.hand, calledTile);
  responder.melds.push({
    type: "pon",
    tiles: [calledTile, calledTile, calledTile],
    calledTile,
    fromPosition: game.lastDiscard!.byPosition
  });
  responder.hand.sort(compareTile);
  clearIppatsuForAll(game);
  clearResponseWindow(game);
  game.turnPosition = responder.position;
  game.phase = "turn_action";
  game.message = `${responder.nickname} called pon and must now discard.`;
  return game;
}

export function callKan(game: InternalGameState, actingUserId: string) {
  const responder = requireResponseSeat(game, actingUserId);
  const response = requireResponseOption(game, "kan");
  const calledTile = response.tile;

  removeTileFromHand(responder.hand, calledTile);
  removeTileFromHand(responder.hand, calledTile);
  removeTileFromHand(responder.hand, calledTile);
  responder.melds.push({
    type: "kan",
    tiles: [calledTile, calledTile, calledTile, calledTile],
    calledTile,
    fromPosition: game.lastDiscard!.byPosition
  });

  if (game.wall.length === 0) {
    game.phase = "round_end";
    game.message = "The wall is empty. Round ended in an exhaustive draw.";
    clearIppatsuForAll(game);
    clearResponseWindow(game);
    return game;
  }

  responder.hand.push(...drawTiles(game.wall, 1));
  responder.hand.sort(compareTile);
  clearIppatsuForAll(game);
  clearResponseWindow(game);
  game.turnPosition = responder.position;
  game.phase = "turn_action";
  game.message = `${responder.nickname} called kan, drew a supplement tile, and must now discard.`;
  return game;
}

export function declareTsumo(game: InternalGameState, actingUserId: string) {
  if (game.phase !== "turn_action") {
    throw new Error("ROUND_NOT_ACTIVE");
  }

  const seat = game.seats.find((item) => item.userId === actingUserId);

  if (!seat || seat.position !== game.turnPosition) {
    throw new Error("NOT_YOUR_TURN");
  }

  const result = buildRoundResult(game, seat, "tsumo");

  if (!result) {
    throw new Error("HAND_NOT_WINNING");
  }

  game.phase = "round_end";
  game.roundResult = result;
  game.message = `${seat.nickname} won by tsumo.`;
  clearResponseWindow(game);
  return game;
}

export function declareRon(game: InternalGameState, actingUserId: string) {
  const responder = requireResponseSeat(game, actingUserId);
  const response = requireResponseOption(game, "ron");
  const result = buildRoundResult(game, responder, "ron", response.tile);

  if (!result) {
    throw new Error("HAND_NOT_WINNING");
  }

  game.phase = "round_end";
  game.roundResult = result;
  game.message = `${responder.nickname} won by ron on ${response.tile}.`;
  clearResponseWindow(game);
  return game;
}

export function callChi(
  game: InternalGameState,
  actingUserId: string,
  consumeTiles: TileCode[]
) {
  const responder = requireResponseSeat(game, actingUserId);
  const calledTile = game.lastDiscard!.tile;
  const response = requireChiOption(game, consumeTiles, calledTile);

  for (const tile of response.consumeTiles) {
    removeTileFromHand(responder.hand, tile);
  }

  responder.melds.push({
    type: "chi",
    tiles: [...response.consumeTiles, calledTile].sort(compareTile),
    calledTile,
    fromPosition: game.lastDiscard!.byPosition
  });
  responder.hand.sort(compareTile);
  clearIppatsuForAll(game);
  clearResponseWindow(game);
  game.turnPosition = responder.position;
  game.phase = "turn_action";
  game.message = `${responder.nickname} called chi and must now discard.`;
  return game;
}

export function getAvailableResponses(
  game: InternalGameState,
  viewerUserId?: string
): ResponseOption[] {
  if (
    game.phase !== "response_window" ||
    !game.responseWindow ||
    !game.lastDiscard ||
    !viewerUserId
  ) {
    return [];
  }

  const responder = getSeatByPosition(game, game.responseWindow.targetPosition);
  if (responder.userId !== viewerUserId) {
    return [];
  }

  return game.responseWindow.options.map((option) => ({ ...option }));
}

export function getAvailableSelfActions(
  game: InternalGameState,
  viewerUserId?: string
): SelfAction[] {
  if (game.phase !== "turn_action" || !viewerUserId) {
    return [];
  }

  const seat = game.seats.find((item) => item.userId === viewerUserId);

  if (!seat || seat.position !== game.turnPosition) {
    return [];
  }

  const actions: SelfAction[] = [];

  if (canDeclareRiichi(seat)) {
    actions.push({ type: "riichi" });
  }

  if (buildRoundResult(game, seat, "tsumo")) {
    actions.push({ type: "tsumo" });
  }

  return actions;
}

function proceedToNextTurn(
  game: InternalGameState,
  fromPosition: SeatPosition,
  prefixMessage?: string
) {
  if (game.wall.length === 0) {
    game.phase = "round_end";
    game.message = "The wall is empty. Round ended in an exhaustive draw.";
    clearResponseWindow(game);
    return game;
  }

  const nextPosition = getNextPosition(fromPosition);
  const nextSeat = getSeatByPosition(game, nextPosition);
  nextSeat.hand.push(...drawTiles(game.wall, 1));
  nextSeat.hand.sort(compareTile);
  clearResponseWindow(game);
  game.turnPosition = nextPosition;
  game.phase = "turn_action";
  game.message = prefixMessage
    ? `${prefixMessage} ${nextSeat.nickname} drew a tile and may now discard.`
    : `${nextSeat.nickname} drew a tile and may now discard.`;
  return game;
}

function selectResponseWindow(
  game: InternalGameState,
  discarderPosition: SeatPosition,
  tile: TileCode
): ResponseWindowState | undefined {
  const nextPosition = getNextPosition(discarderPosition);

  for (const position of orderedPositionsFrom(discarderPosition)) {
    if (position === discarderPosition) {
      continue;
    }

    const seat = getSeatByPosition(game, position);
    const sameTileCount = seat.hand.filter((handTile) => handTile === tile).length;
    const options: ResponseOption[] = [];

    if (buildRoundResult(game, seat, "ron", tile)) {
      options.push({ type: "ron", tile });
    }

    if (sameTileCount >= 3) {
      options.push({ type: "kan", tile });
    }

    if (sameTileCount >= 2) {
      options.push({ type: "pon", tile });
    }

    if (options.length > 0) {
      return {
        targetPosition: position,
        options
      };
    }
  }

  const chiSeat = getSeatByPosition(game, nextPosition);
  const chiOptions = getChiOptions(chiSeat.hand, tile);

  if (chiOptions.length > 0) {
    return {
      targetPosition: nextPosition,
      options: chiOptions
    };
  }

  return undefined;
}

function buildRoundResult(
  game: InternalGameState,
  seat: InternalGameSeat,
  winType: WinType,
  winningTile?: TileCode
): RoundResult | undefined {
  const finalWinningTile = winningTile ?? seat.hand[seat.hand.length - 1];

  if (!finalWinningTile) {
    return undefined;
  }

  const concealedTiles =
    winType === "ron"
      ? [...seat.hand, finalWinningTile].sort(compareTile)
      : [...seat.hand].sort(compareTile);
  const analysis = analyzeWinningHand(concealedTiles, seat.melds);

  if (!analysis) {
    return undefined;
  }

  const yaku = collectYaku(game, seat, analysis, winType, finalWinningTile);

  if (yaku.length === 0) {
    return undefined;
  }

  return {
    winnerUserId: seat.userId,
    winnerPosition: seat.position,
    winType,
    winningTile: finalWinningTile,
    handShape: analysis.handShape,
    yaku,
    totalHan: yaku.reduce((sum, item) => sum + item.han, 0)
  };
}

function analyzeWinningHand(tiles: TileCode[], melds: InternalMeld[]): HandAnalysis | undefined {
  if (tiles.length % 3 !== 2) {
    return undefined;
  }

  if (melds.length === 0 && isSevenPairs(tiles)) {
    return {
      handShape: "chiitoitsu"
    };
  }

  const concealedSetCount = 4 - melds.length;

  if (concealedSetCount < 0) {
    return undefined;
  }

  const pattern = analyzeStandardHand(tiles, concealedSetCount);

  if (!pattern) {
    return undefined;
  }

  return {
    handShape: "standard",
    pattern
  };
}

function analyzeStandardHand(
  tiles: TileCode[],
  concealedSetCount: number
): StandardHandPattern | undefined {
  const counts = countTiles(tiles);

  for (const [tile, count] of counts.entries()) {
    if (count < 2) {
      continue;
    }

    counts.set(tile, count - 2);
    const concealedSets = formConcealedSets(counts, concealedSetCount);
    counts.set(tile, count);

    if (concealedSets) {
      return {
        pair: tile,
        concealedSets
      };
    }
  }

  return undefined;
}

function formConcealedSets(
  counts: Map<TileCode, number>,
  remainingSets: number
): ConcealedSet[] | undefined {
  const nextTile = Array.from(counts.entries()).find(([, count]) => count > 0)?.[0];

  if (!nextTile) {
    return remainingSets === 0 ? [] : undefined;
  }

  if (remainingSets === 0) {
    return undefined;
  }

  const nextCount = counts.get(nextTile) ?? 0;

  if (nextCount >= 3) {
    counts.set(nextTile, nextCount - 3);
    const tripletResult = formConcealedSets(counts, remainingSets - 1);
    counts.set(nextTile, nextCount);

    if (tripletResult) {
      return [
        {
          type: "triplet",
          tiles: [nextTile, nextTile, nextTile]
        },
        ...tripletResult
      ];
    }
  }

  const suit = nextTile.slice(-1);
  const value = Number(nextTile.slice(0, -1));

  if (suit !== "z" && value <= 7) {
    const seqA = `${value}${suit}` as TileCode;
    const seqB = `${value + 1}${suit}` as TileCode;
    const seqC = `${value + 2}${suit}` as TileCode;

    if ((counts.get(seqB) ?? 0) > 0 && (counts.get(seqC) ?? 0) > 0) {
      counts.set(seqA, (counts.get(seqA) ?? 0) - 1);
      counts.set(seqB, (counts.get(seqB) ?? 0) - 1);
      counts.set(seqC, (counts.get(seqC) ?? 0) - 1);

      const sequenceResult = formConcealedSets(counts, remainingSets - 1);

      counts.set(seqA, (counts.get(seqA) ?? 0) + 1);
      counts.set(seqB, (counts.get(seqB) ?? 0) + 1);
      counts.set(seqC, (counts.get(seqC) ?? 0) + 1);

      if (sequenceResult) {
        return [
          {
            type: "sequence",
            tiles: [seqA, seqB, seqC]
          },
          ...sequenceResult
        ];
      }
    }
  }

  return undefined;
}

function collectYaku(
  game: InternalGameState,
  seat: InternalGameSeat,
  analysis: HandAnalysis,
  winType: WinType,
  winningTile: TileCode
): RoundYaku[] {
  const allTiles = getAllWinningTiles(seat, winType, winningTile);
  const yaku: RoundYaku[] = [];

  if (seat.riichi?.declared) {
    yaku.push({
      code: "riichi",
      name: "Riichi",
      han: 1
    });
  }

  if (seat.riichi?.ippatsuEligible) {
    yaku.push({
      code: "ippatsu",
      name: "Ippatsu",
      han: 1
    });
  }

  if (winType === "tsumo" && seat.melds.length === 0) {
    yaku.push({
      code: "menzen_tsumo",
      name: "Menzen Tsumo",
      han: 1
    });
  }

  if (analysis.handShape === "chiitoitsu") {
    yaku.push({
      code: "chiitoitsu",
      name: "Chiitoitsu",
      han: 2
    });
  }

  if (allTiles.every(isSimpleTile)) {
    yaku.push({
      code: "tanyao",
      name: "Tanyao",
      han: 1
    });
  }

  if (
    analysis.handShape === "standard" &&
    seat.melds.length === 0 &&
    analysis.pattern.concealedSets.every((set) => set.type === "sequence") &&
    !isValueTile(analysis.pattern.pair, seat.position, game.roundWind) &&
    hasOpenWait(analysis.pattern, winningTile)
  ) {
    yaku.push({
      code: "pinfu",
      name: "Pinfu",
      han: 1
    });
  }

  if (
    analysis.handShape === "standard" &&
    analysis.pattern.concealedSets.every((set) => set.type === "triplet") &&
    seat.melds.every((meld) => meld.type !== "chi")
  ) {
    yaku.push({
      code: "toitoi",
      name: "Toitoi",
      han: 2
    });
  }

  yaku.push(...collectYakuhai(game.roundWind, seat, analysis));

  return yaku;
}

function collectYakuhai(
  roundWind: SeatPosition,
  seat: InternalGameSeat,
  analysis: HandAnalysis
): RoundYaku[] {
  const yaku: RoundYaku[] = [];
  const tripletTiles = getTripletLikeTiles(seat, analysis);

  for (const tile of tripletTiles) {
    if (tile === "5z") {
      yaku.push({
        code: "yakuhai_haku",
        name: "Yakuhai (Haku)",
        han: 1
      });
    }

    if (tile === "6z") {
      yaku.push({
        code: "yakuhai_hatsu",
        name: "Yakuhai (Hatsu)",
        han: 1
      });
    }

    if (tile === "7z") {
      yaku.push({
        code: "yakuhai_chun",
        name: "Yakuhai (Chun)",
        han: 1
      });
    }

    if (tile === getWindTile(seat.position)) {
      yaku.push({
        code: "yakuhai_seat_wind",
        name: "Yakuhai (Seat Wind)",
        han: 1
      });
    }

    if (tile === getWindTile(roundWind)) {
      yaku.push({
        code: "yakuhai_round_wind",
        name: "Yakuhai (Round Wind)",
        han: 1
      });
    }
  }

  return yaku;
}

function getTripletLikeTiles(seat: InternalGameSeat, analysis: HandAnalysis) {
  const tiles: TileCode[] = [];

  if (analysis.handShape === "standard") {
    for (const set of analysis.pattern.concealedSets) {
      if (set.type === "triplet") {
        tiles.push(set.tiles[0]);
      }
    }
  }

  for (const meld of seat.melds) {
    if (meld.type !== "chi") {
      tiles.push(meld.tiles[0]);
    }
  }

  return tiles;
}

function hasOpenWait(pattern: StandardHandPattern, winningTile: TileCode) {
  for (const set of pattern.concealedSets) {
    if (set.type !== "sequence" || !set.tiles.includes(winningTile)) {
      continue;
    }

    const startValue = Number(set.tiles[0].slice(0, -1));
    const winningValue = Number(winningTile.slice(0, -1));

    if (winningValue === startValue + 1) {
      continue;
    }

    if (winningValue === startValue && startValue > 1) {
      return true;
    }

    if (winningValue === startValue + 2 && startValue < 7) {
      return true;
    }
  }

  return false;
}

function getAllWinningTiles(
  seat: InternalGameSeat,
  winType: WinType,
  winningTile: TileCode
) {
  const concealedTiles =
    winType === "ron" ? [...seat.hand, winningTile] : [...seat.hand];

  return [...concealedTiles, ...seat.melds.flatMap((meld) => meld.tiles)];
}

function canDeclareRiichi(seat: InternalGameSeat) {
  if (seat.melds.length > 0 || seat.riichi?.declared || seat.hand.length !== 14) {
    return false;
  }

  return hasRiichiReadyShape(seat.hand, seat.melds);
}

function hasRiichiReadyShape(hand: TileCode[], melds: InternalMeld[]) {
  const uniqueTiles = [...new Set(hand)];

  return uniqueTiles.some((tile) => {
    const copy = [...hand];
    removeTileFromHand(copy, tile);
    return isTenpai(copy, melds);
  });
}

function isTenpai(tiles: TileCode[], melds: InternalMeld[]) {
  return ALL_TILE_TYPES.some((tile) =>
    Boolean(analyzeWinningHand([...tiles, tile].sort(compareTile), melds))
  );
}

function getChiOptions(hand: TileCode[], tile: TileCode): ResponseOption[] {
  const suit = tile.slice(-1);

  if (suit === "z") {
    return [];
  }

  const value = Number(tile.slice(0, -1));
  const candidates: TileCode[][] = [];

  if (value >= 3) {
    candidates.push([`${value - 2}${suit}` as TileCode, `${value - 1}${suit}` as TileCode]);
  }

  if (value >= 2 && value <= 8) {
    candidates.push([`${value - 1}${suit}` as TileCode, `${value + 1}${suit}` as TileCode]);
  }

  if (value <= 7) {
    candidates.push([`${value + 1}${suit}` as TileCode, `${value + 2}${suit}` as TileCode]);
  }

  return candidates
    .filter((consumeTiles) => hasTiles(hand, consumeTiles))
    .map((consumeTiles) => ({
      type: "chi" as const,
      tile,
      consumeTiles
    }));
}

function hasTiles(hand: TileCode[], consumeTiles: TileCode[]) {
  const copy = [...hand];

  for (const tile of consumeTiles) {
    const index = copy.indexOf(tile);

    if (index === -1) {
      return false;
    }

    copy.splice(index, 1);
  }

  return true;
}

function requireResponseSeat(game: InternalGameState, actingUserId: string) {
  if (game.phase !== "response_window" || !game.responseWindow || !game.lastDiscard) {
    throw new Error("NO_RESPONSE_WINDOW");
  }

  const responder = getSeatByPosition(game, game.responseWindow.targetPosition);

  if (responder.userId !== actingUserId) {
    throw new Error("RESPONSE_NOT_ALLOWED");
  }

  return responder;
}

function requireResponseOption(
  game: InternalGameState,
  type: Extract<ResponseOption["type"], "pon" | "kan" | "ron">
) {
  const option = game.responseWindow?.options.find((item) => item.type === type);

  if (!option || option.type !== type) {
    throw new Error("RESPONSE_NOT_ALLOWED");
  }

  return option;
}

function requireChiOption(game: InternalGameState, consumeTiles: TileCode[], tile: TileCode) {
  const key = normalizeTiles(consumeTiles);
  const option = game.responseWindow?.options.find(
    (item) =>
      item.type === "chi" &&
      item.tile === tile &&
      normalizeTiles(item.consumeTiles) === key
  );

  if (!option || option.type !== "chi") {
    throw new Error("RESPONSE_NOT_ALLOWED");
  }

  return option;
}

function clearResponseWindow(game: InternalGameState) {
  game.responseWindow = undefined;
  game.lastDiscard = undefined;
}

function clearIppatsuForAll(game: InternalGameState) {
  for (const seat of game.seats) {
    if (seat.riichi?.ippatsuEligible) {
      seat.riichi.ippatsuEligible = false;
    }
  }
}

function updateRiichiStateAfterDiscard(seat: InternalGameSeat) {
  if (!seat.riichi?.declared) {
    return;
  }

  if (seat.riichi.pendingDiscard) {
    seat.riichi.pendingDiscard = false;
    return;
  }

  if (seat.riichi.ippatsuEligible) {
    seat.riichi.ippatsuEligible = false;
  }
}

function isSevenPairs(tiles: TileCode[]) {
  if (tiles.length !== 14) {
    return false;
  }

  const counts = countTiles(tiles);
  return Array.from(counts.values()).every((count) => count === 2);
}

function countTiles(tiles: TileCode[]) {
  const counts = new Map<TileCode, number>();

  for (const tile of tiles) {
    counts.set(tile, (counts.get(tile) ?? 0) + 1);
  }

  return counts;
}

function isSimpleTile(tile: TileCode) {
  const suit = tile.slice(-1);
  const value = Number(tile.slice(0, -1));

  return suit !== "z" && value >= 2 && value <= 8;
}

function isValueTile(tile: TileCode, seatPosition: SeatPosition, roundWind: SeatPosition) {
  if (tile === "5z" || tile === "6z" || tile === "7z") {
    return true;
  }

  if (tile === getWindTile(seatPosition) || tile === getWindTile(roundWind)) {
    return true;
  }

  return false;
}

function getWindTile(position: SeatPosition): TileCode {
  switch (position) {
    case "east":
      return "1z";
    case "south":
      return "2z";
    case "west":
      return "3z";
    default:
      return "4z";
  }
}

function createTileTypeList() {
  const tiles: TileCode[] = [];

  for (const suit of ["m", "p", "s"] as const) {
    for (let value = 1 as const; value <= 9; value += 1) {
      tiles.push(`${value}${suit}` as TileCode);
    }
  }

  for (let value = 1 as const; value <= 7; value += 1) {
    tiles.push(`${value}z` as TileCode);
  }

  return tiles;
}

function createShuffledWall(): TileCode[] {
  const tiles: TileCode[] = [];

  for (const suit of ["m", "p", "s"] as const) {
    for (let value = 1 as const; value <= 9; value += 1) {
      for (let copy = 0; copy < 4; copy += 1) {
        tiles.push(`${value}${suit}` as TileCode);
      }
    }
  }

  for (let value = 1 as const; value <= 7; value += 1) {
    for (let copy = 0; copy < 4; copy += 1) {
      tiles.push(`${value}z` as TileCode);
    }
  }

  for (let index = tiles.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [tiles[index], tiles[swapIndex]] = [tiles[swapIndex], tiles[index]];
  }

  return tiles;
}

function drawTiles(wall: TileCode[], count: number) {
  return wall.splice(0, count);
}

function removeTileFromHand(hand: TileCode[], tile: TileCode) {
  const tileIndex = hand.indexOf(tile);

  if (tileIndex === -1) {
    throw new Error("TILE_NOT_IN_HAND");
  }

  hand.splice(tileIndex, 1);
}

function getNextPosition(position: SeatPosition): SeatPosition {
  const index = TURN_ORDER.indexOf(position);
  return TURN_ORDER[(index + 1) % TURN_ORDER.length];
}

function orderedPositionsFrom(position: SeatPosition): SeatPosition[] {
  const result: SeatPosition[] = [];
  let current = position;

  for (let index = 0; index < TURN_ORDER.length - 1; index += 1) {
    current = getNextPosition(current);
    result.push(current);
  }

  return result;
}

function getSeatByPosition(game: InternalGameState, position: SeatPosition) {
  const seat = game.seats.find((item) => item.position === position);

  if (!seat) {
    throw new Error("SEAT_NOT_FOUND");
  }

  return seat;
}

function normalizeTiles(tiles: TileCode[]) {
  return [...tiles].sort(compareTile).join(",");
}

function compareTile(left: TileCode, right: TileCode) {
  const leftSuitOrder = getSuitOrder(left.slice(-1));
  const rightSuitOrder = getSuitOrder(right.slice(-1));

  if (leftSuitOrder !== rightSuitOrder) {
    return leftSuitOrder - rightSuitOrder;
  }

  return Number(left.slice(0, -1)) - Number(right.slice(0, -1));
}

function getSuitOrder(suit: string) {
  switch (suit) {
    case "m":
      return 0;
    case "p":
      return 1;
    case "s":
      return 2;
    default:
      return 3;
  }
}
