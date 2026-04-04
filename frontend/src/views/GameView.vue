<template>
  <section class="panel">
    <h2>{{ t.game.title }}</h2>
    <p v-if="room?.game">{{ t.game.intro }}</p>
    <p v-else>{{ t.game.missing }}</p>

    <div v-if="room?.game" class="meta">
      <span>{{ t.game.roomIdLabel }}: {{ room.roomId }}</span>
      <span>{{ t.game.phaseLabel }}: {{ phaseLabel }}</span>
      <span>{{ t.game.dealerLabel }}: {{ dealerLabel }}</span>
      <span>{{ t.game.turnLabel }}: {{ turnLabel }}</span>
      <span>{{ t.game.wallLabel }}: {{ room.game.wallCount }}</span>
    </div>

    <div v-if="room?.game" class="game-table">
      <article class="table-seat" v-for="seat in tableSeats" :key="seat.position">
        <div class="table-seat-header">
          <strong>{{ seat.position }}</strong>
          <span>{{ seat.badge }}</span>
        </div>
        <p>{{ seat.player }}</p>
        <small>{{ seat.hand }}</small>
        <small>{{ seat.discards }}</small>
        <small>{{ seat.melds }}</small>
        <small>{{ seat.riichi }}</small>
      </article>
    </div>

    <div v-if="room?.game" class="panel hand-panel">
      <h3>{{ t.game.handAreaTitle }}</h3>
      <p>{{ handHint }}</p>
      <div class="hand-row">
        <button
          v-for="(tile, index) in viewerHand"
          :key="`${tile}-${index}`"
          class="tile-button"
          type="button"
          :disabled="!room.game.canDiscard"
          @click="roomStore.discardTile(tile)"
        >
          {{ tile }}
        </button>
      </div>
    </div>

    <div v-if="room?.game?.availableSelfActions.length" class="panel hand-panel">
      <h3>{{ locale === 'zh-CN' ? '主动操作' : 'Self Actions' }}</h3>
      <div class="button-row">
        <button
          v-for="action in room.game.availableSelfActions"
          :key="action.type"
          type="button"
          @click="handleSelfAction(action.type)"
        >
          {{ formatSelfAction(action.type) }}
        </button>
      </div>
    </div>

    <div v-if="room?.game?.availableResponses.length" class="panel hand-panel">
      <h3>{{ t.game.responseTitle }}</h3>
      <p>{{ t.game.responseHint }}</p>
      <div class="button-row">
        <button
          v-for="response in room.game.availableResponses"
          :key="`${response.type}-${response.tile}-${response.consumeTiles?.join('-') ?? ''}`"
          type="button"
          @click="handleResponse(response)"
        >
          {{ formatResponse(response) }}
        </button>
        <button class="ghost-button" type="button" @click="roomStore.passResponse()">
          {{ t.game.passButton }}
        </button>
      </div>
    </div>

    <div v-if="room?.game?.roundResult" class="panel hand-panel">
      <h3>{{ locale === 'zh-CN' ? '和牌结果' : 'Winning Result' }}</h3>
      <p>
        {{ formatWinType(room.game.roundResult.winType) }}
        · {{ room.game.roundResult.winningTile }}
        · {{ formatHan(room.game.roundResult.totalHan) }}
      </p>
      <p>{{ formatYakuList(room.game.roundResult.yaku) }}</p>
    </div>

    <p v-if="room?.game" class="status-text">{{ gameMessage }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "../i18n";
import { useRoomStore } from "../stores/room";
import { useSessionStore } from "../stores/session";

const { t, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const roomStore = useRoomStore();
const sessionStore = useSessionStore();

const room = computed(() => roomStore.room);
const gameMessage = computed(() =>
  room.value?.game?.message
    ? locale.value === "zh-CN"
      ? translateGameMessage(room.value.game.message)
      : room.value.game.message
    : ""
);
const phaseLabel = computed(() =>
  room.value?.game?.phase === "round_end"
    ? t.value.game.phaseRoundEnd
    : room.value?.game?.phase === "response_window"
      ? t.value.game.phaseResponseWindow
      : t.value.game.phaseTurnAction
);
const dealerLabel = computed(() => formatPosition(room.value?.game?.dealerPosition));
const turnLabel = computed(() => formatPosition(room.value?.game?.turnPosition));
const viewerHand = computed(() => room.value?.game?.viewerHand ?? []);
const handHint = computed(() =>
  room.value?.game?.availableResponses.length
    ? t.value.game.handHintResponse
    : room.value?.game?.canDiscard
      ? t.value.game.handHintActive
      : t.value.game.handHintWaiting
);
const tableSeats = computed(() =>
  room.value?.game?.seats.map((seat) => ({
    position: formatPosition(seat.position),
    player: formatPlayer(seat.nickname),
    hand: `${t.value.game.handLabel}: ${seat.handTileCount}`,
    discards: `${t.value.game.discardsLabel}: ${seat.discards.length ? seat.discards.join(" ") : "-"}`,
    melds: `${t.value.game.meldsLabel}: ${seat.melds.length ? seat.melds.map((meld) => `${formatMeldType(meld.type)} ${meld.tiles.join(" ")}`).join(" | ") : "-"}`,
    riichi: seat.riichiDeclared
      ? locale.value === "zh-CN"
        ? "立直: 已宣言"
        : "Riichi: Declared"
      : locale.value === "zh-CN"
        ? "立直: 未宣言"
        : "Riichi: Not Declared",
    badge:
      seat.position === room.value?.game?.dealerPosition
        ? t.value.game.dealerBadge
        : seat.position === room.value?.game?.turnPosition
          ? t.value.game.turnBadge
          : t.value.game.playerBadge
  })) ?? []
);

onMounted(async () => {
  const roomId = getRoomId(route.params.roomId);

  if (!roomId) {
    await router.push("/lobby");
    return;
  }

  await roomStore.hydrateRoom(roomId);

  if (roomStore.room?.status !== "playing") {
    await router.push(`/room/${roomId}`);
  }
});

watch(
  () => roomStore.room?.status,
  async (status) => {
    const roomId = getRoomId(route.params.roomId);

    if (roomId && status && status !== "playing") {
      await router.push(`/room/${roomId}`);
    }
  }
);

function getRoomId(roomId: string | string[] | undefined) {
  return Array.isArray(roomId) ? roomId[0] : roomId;
}

function formatPosition(position?: string) {
  const map = {
    east: t.value.room.seats[0].position,
    south: t.value.room.seats[1].position,
    west: t.value.room.seats[2].position,
    north: t.value.room.seats[3].position
  };

  return position ? map[position as keyof typeof map] ?? position : "-";
}

function formatPlayer(name?: string) {
  if (!name) {
    return "-";
  }

  return name === sessionStore.session?.nickname ? `${name} (${t.value.room.you})` : name;
}

function translateGameMessage(message: string) {
  const replacements: Array<[string, string]> = [
    ["Initial dealing complete. East seat will act first.", "发牌完成，东家先手。"],
    ["The wall is empty. Round ended in an exhaustive draw.", "牌山已空，本局流局。"]
  ];

  for (const [source, target] of replacements) {
    if (message === source) {
      return target;
    }
  }

  if (message.includes(" drew a tile and may now discard.")) {
    return `${message.replace(" drew a tile and may now discard.", "")} 摸了一张牌，现在轮到他出牌。`;
  }

  if (message.includes(" may respond to ")) {
    const [nickname, tile] = message.replace(".", "").split(" may respond to ");
    return `${nickname} 可以对 ${tile} 进行响应。`;
  }

  if (message.includes(" called pon and must now discard.")) {
    return `${message.replace(" called pon and must now discard.", "")} 已碰牌，现在轮到他出牌。`;
  }

  if (message.includes(" called chi and must now discard.")) {
    return `${message.replace(" called chi and must now discard.", "")} 已吃牌，现在轮到他出牌。`;
  }

  if (message.includes(" called kan, drew a supplement tile, and must now discard.")) {
    return `${message.replace(" called kan, drew a supplement tile, and must now discard.", "")} 已杠牌并补牌，现在轮到他出牌。`;
  }

  if (message.includes(" declared riichi and must now discard.")) {
    return `${message.replace(" declared riichi and must now discard.", "")} 已宣言立直，现在需要打出一张牌。`;
  }

  if (message.includes(" won by tsumo.")) {
    return `${message.replace(" won by tsumo.", "")} 自摸和牌。`;
  }

  if (message.includes(" won by ron on ")) {
    const [nickname, tile] = message.replace(".", "").split(" won by ron on ");
    return `${nickname} 荣和 ${tile}。`;
  }

  return message;
}

function handleSelfAction(type: string) {
  if (type === "riichi") {
    roomStore.declareRiichi();
    return;
  }

  if (type === "tsumo") {
    roomStore.callTsumo();
  }
}

function handleResponse(response: { type: string; tile: string; consumeTiles?: string[] }) {
  if (response.type === "pon") {
    roomStore.callPon();
    return;
  }

  if (response.type === "chi" && response.consumeTiles) {
    roomStore.callChi(response.consumeTiles);
    return;
  }

  if (response.type === "kan") {
    roomStore.callKan();
    return;
  }

  if (response.type === "ron") {
    roomStore.callRon();
  }
}

function formatResponse(response: { type: string; tile: string; consumeTiles?: string[] }) {
  if (response.type === "pon") {
    return locale.value === "zh-CN" ? `碰 ${response.tile}` : `Pon ${response.tile}`;
  }

  if (response.type === "kan") {
    return locale.value === "zh-CN" ? `杠 ${response.tile}` : `Kan ${response.tile}`;
  }

  if (response.type === "ron") {
    return locale.value === "zh-CN" ? `荣和 ${response.tile}` : `Ron ${response.tile}`;
  }

  if (response.type === "chi" && response.consumeTiles) {
    const tiles = [...response.consumeTiles, response.tile].join(" ");
    return locale.value === "zh-CN" ? `吃 ${tiles}` : `Chi ${tiles}`;
  }

  return response.type;
}

function formatSelfAction(type: string) {
  if (type === "riichi") {
    return locale.value === "zh-CN" ? "立直" : "Riichi";
  }

  return locale.value === "zh-CN" ? "自摸" : "Tsumo";
}

function formatMeldType(type: string) {
  if (locale.value === "zh-CN") {
    return type === "chi" ? "吃" : type === "pon" ? "碰" : "杠";
  }

  return type === "chi" ? "Chi" : type === "pon" ? "Pon" : "Kan";
}

function formatWinType(type: string) {
  if (locale.value === "zh-CN") {
    return type === "tsumo" ? "自摸" : "荣和";
  }

  return type === "tsumo" ? "Tsumo" : "Ron";
}

function formatHan(totalHan: number) {
  return locale.value === "zh-CN" ? `${totalHan} 番` : `${totalHan} Han`;
}

function formatYakuList(yaku: Array<{ code: string; han: number }>) {
  const labels = yaku.map((item) => `${formatYakuName(item.code)} ${item.han}`);
  return labels.join(" / ");
}

function formatYakuName(code: string) {
  if (locale.value === "zh-CN") {
    switch (code) {
      case "menzen_tsumo":
        return "门前清自摸";
      case "riichi":
        return "立直";
      case "ippatsu":
        return "一发";
      case "pinfu":
        return "平和";
      case "tanyao":
        return "断幺九";
      case "toitoi":
        return "对对和";
      case "chiitoitsu":
        return "七对子";
      case "yakuhai_haku":
        return "役牌 白";
      case "yakuhai_hatsu":
        return "役牌 发";
      case "yakuhai_chun":
        return "役牌 中";
      case "yakuhai_seat_wind":
        return "役牌 自风";
      case "yakuhai_round_wind":
        return "役牌 场风";
      default:
        return code;
    }
  }

  switch (code) {
    case "menzen_tsumo":
      return "Menzen Tsumo";
    case "riichi":
      return "Riichi";
    case "ippatsu":
      return "Ippatsu";
    case "pinfu":
      return "Pinfu";
    case "tanyao":
      return "Tanyao";
    case "toitoi":
      return "Toitoi";
    case "chiitoitsu":
      return "Chiitoitsu";
    case "yakuhai_haku":
      return "Yakuhai Haku";
    case "yakuhai_hatsu":
      return "Yakuhai Hatsu";
    case "yakuhai_chun":
      return "Yakuhai Chun";
    case "yakuhai_seat_wind":
      return "Yakuhai Seat Wind";
    case "yakuhai_round_wind":
      return "Yakuhai Round Wind";
    default:
      return code;
  }
}
</script>
