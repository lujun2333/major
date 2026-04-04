<template>
  <section class="panel">
    <div class="testlab-header">
      <div>
        <h2>{{ t.testLab.title }}</h2>
        <p>{{ t.testLab.intro }}</p>
      </div>
      <div class="button-row">
        <button type="button" :disabled="isBusy" @click="handleBootstrap">
          {{ t.testLab.bootstrap }}
        </button>
        <button
          type="button"
          class="ghost-button"
          :disabled="!snapshot?.roomId || isBusy"
          @click="applyPreset('tsumo')"
        >
          {{ t.testLab.presetTsumo }}
        </button>
        <button
          type="button"
          class="ghost-button"
          :disabled="!snapshot?.roomId || isBusy"
          @click="applyPreset('ron')"
        >
          {{ t.testLab.presetRon }}
        </button>
        <button
          type="button"
          class="ghost-button"
          :disabled="!snapshot?.roomId || isBusy"
          @click="applyPreset('riichi')"
        >
          {{ locale === "zh-CN" ? "加载立直预设" : "Load Riichi Preset" }}
        </button>
        <button
          type="button"
          class="ghost-button"
          :disabled="!snapshot?.roomId || isBusy"
          @click="refreshViews"
        >
          {{ t.testLab.refresh }}
        </button>
      </div>
    </div>

    <div v-if="snapshot" class="meta">
      <span>{{ t.testLab.roomIdLabel }}: {{ snapshot.roomId }}</span>
      <span>{{ t.testLab.tip }}</span>
    </div>

    <p v-if="errorMessage" class="error-text">{{ errorMessage }}</p>

    <div v-if="snapshot" class="testlab-grid">
      <article class="panel" v-for="view in snapshot.views" :key="view.userId">
        <div class="testlab-seat-head">
          <strong>{{ formatPosition(view.position) }} / {{ view.nickname }}</strong>
          <span>{{ view.userId }}</span>
        </div>

        <div class="meta">
          <span>{{ t.testLab.phaseLabel }}: {{ view.room.game?.phase ?? "-" }}</span>
          <span>{{ t.testLab.turnLabel }}: {{ formatPosition(view.room.game?.turnPosition) }}</span>
          <span>{{ t.testLab.wallLabel }}: {{ view.room.game?.wallCount ?? "-" }}</span>
        </div>

        <div class="testlab-block">
          <h3>{{ t.testLab.handTitle }}</h3>
          <div class="hand-row">
            <button
              v-for="(tile, index) in view.room.game?.viewerHand ?? []"
              :key="`${view.userId}-${tile}-${index}`"
              class="tile-button"
              type="button"
              :disabled="!view.room.game?.canDiscard || isBusy"
              @click="playDiscard(view.userId, tile)"
            >
              {{ tile }}
            </button>
          </div>
        </div>

        <div v-if="view.room.game?.availableResponses.length" class="testlab-block">
          <h3>{{ t.testLab.responsesTitle }}</h3>
          <div class="button-row">
            <button
              v-for="response in view.room.game.availableResponses"
              :key="`${view.userId}-${response.type}-${response.tile}-${response.consumeTiles?.join('-') ?? ''}`"
              type="button"
              :disabled="isBusy"
              @click="playResponse(view.userId, response)"
            >
              {{ formatResponse(response) }}
            </button>
            <button
              class="ghost-button"
              type="button"
              :disabled="isBusy"
              @click="playPass(view.userId)"
            >
              {{ t.testLab.pass }}
            </button>
          </div>
        </div>

        <div v-if="view.room.game?.availableSelfActions.length" class="testlab-block">
          <h3>{{ t.testLab.winsTitle }}</h3>
          <div class="button-row">
            <button
              v-for="action in view.room.game.availableSelfActions"
              :key="`${view.userId}-${action.type}`"
              type="button"
              :disabled="isBusy"
              @click="playSelfAction(view.userId, action.type)"
            >
              {{ formatSelfAction(action.type) }}
            </button>
          </div>
        </div>

        <div class="testlab-block">
          <h3>{{ t.testLab.tableTitle }}</h3>
          <div
            class="meta"
            v-for="seat in view.room.game?.seats ?? []"
            :key="`${view.userId}-${seat.position}`"
          >
            <span>{{ formatPosition(seat.position) }}: {{ seat.discards.join(" ") || "-" }}</span>
            <span>{{ t.testLab.meldsLabel }}: {{ formatMelds(seat.melds) }}</span>
          </div>
        </div>

        <div v-if="view.room.game?.roundResult" class="testlab-block">
          <h3>{{ t.testLab.resultTitle }}</h3>
          <div class="meta">
            <span>{{ formatPosition(view.room.game.roundResult.winnerPosition) }}</span>
            <span>{{ formatWinType(view.room.game.roundResult.winType) }}</span>
            <span>{{ view.room.game.roundResult.winningTile }}</span>
          </div>
          <div class="meta">
            <span>{{ formatHandShape(view.room.game.roundResult.handShape) }}</span>
            <span>{{ formatHan(view.room.game.roundResult.totalHan) }}</span>
          </div>
          <div class="meta">
            <span>{{ formatYakuList(view.room.game.roundResult.yaku) }}</span>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from "vue";
import {
  bootstrapDebugGame,
  debugChi,
  debugDiscard,
  debugKan,
  debugPass,
  debugPon,
  debugPreset,
  debugRiichi,
  debugRon,
  debugTsumo,
  fetchDebugViews,
  type DebugRoomSnapshot
} from "../lib/api";
import { useI18n } from "../i18n";

const { t, locale } = useI18n();
const snapshot = ref<DebugRoomSnapshot | null>(null);
const isBusy = ref(false);
const errorMessage = ref("");

async function handleBootstrap() {
  await run(async () => {
    snapshot.value = await bootstrapDebugGame();
  });
}

async function refreshViews() {
  if (!snapshot.value?.roomId) {
    return;
  }

  await run(async () => {
    snapshot.value = await fetchDebugViews(snapshot.value!.roomId);
  });
}

async function applyPreset(preset: "tsumo" | "ron" | "riichi") {
  if (!snapshot.value?.roomId) {
    return;
  }

  await run(async () => {
    snapshot.value = await debugPreset(snapshot.value!.roomId, { preset });
  });
}

async function playDiscard(userId: string, tile: string) {
  if (!snapshot.value?.roomId) {
    return;
  }

  await run(async () => {
    snapshot.value = await debugDiscard(snapshot.value!.roomId, { userId, tile });
  });
}

async function playPass(userId: string) {
  if (!snapshot.value?.roomId) {
    return;
  }

  await run(async () => {
    snapshot.value = await debugPass(snapshot.value!.roomId, { userId });
  });
}

async function playResponse(
  userId: string,
  response: { type: string; tile: string; consumeTiles?: string[] }
) {
  if (!snapshot.value?.roomId) {
    return;
  }

  await run(async () => {
    if (response.type === "ron") {
      snapshot.value = await debugRon(snapshot.value!.roomId, { userId });
      return;
    }

    if (response.type === "pon") {
      snapshot.value = await debugPon(snapshot.value!.roomId, { userId });
      return;
    }

    if (response.type === "kan") {
      snapshot.value = await debugKan(snapshot.value!.roomId, { userId });
      return;
    }

    if (response.type === "chi" && response.consumeTiles) {
      snapshot.value = await debugChi(snapshot.value!.roomId, {
        userId,
        consumeTiles: response.consumeTiles
      });
    }
  });
}

async function playSelfAction(userId: string, type: string) {
  if (!snapshot.value?.roomId) {
    return;
  }

  await run(async () => {
    if (type === "riichi") {
      snapshot.value = await debugRiichi(snapshot.value!.roomId, { userId });
      return;
    }

    if (type === "tsumo") {
      snapshot.value = await debugTsumo(snapshot.value!.roomId, { userId });
    }
  });
}

async function run(action: () => Promise<void>) {
  isBusy.value = true;
  errorMessage.value = "";

  try {
    await action();
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t.value.testLab.defaultError;
  } finally {
    isBusy.value = false;
  }
}

function formatPosition(position?: string) {
  if (!position) {
    return "-";
  }

  const map = {
    east: locale.value === "zh-CN" ? "东" : "East",
    south: locale.value === "zh-CN" ? "南" : "South",
    west: locale.value === "zh-CN" ? "西" : "West",
    north: locale.value === "zh-CN" ? "北" : "North"
  };

  return map[position as keyof typeof map] ?? position;
}

function formatResponse(response: { type: string; tile: string; consumeTiles?: string[] }) {
  if (response.type === "chi" && response.consumeTiles) {
    const tiles = [...response.consumeTiles, response.tile].join(" ");
    return locale.value === "zh-CN" ? `吃 ${tiles}` : `Chi ${tiles}`;
  }

  if (response.type === "pon") {
    return locale.value === "zh-CN" ? `碰 ${response.tile}` : `Pon ${response.tile}`;
  }

  if (response.type === "kan") {
    return locale.value === "zh-CN" ? `杠 ${response.tile}` : `Kan ${response.tile}`;
  }

  if (response.type === "ron") {
    return locale.value === "zh-CN" ? `荣和 ${response.tile}` : `Ron ${response.tile}`;
  }

  return response.type;
}

function formatMelds(melds: Array<{ type: string; tiles: string[] }>) {
  if (!melds.length) {
    return "-";
  }

  return melds
    .map((meld) => {
      const label =
        locale.value === "zh-CN"
          ? meld.type === "chi"
            ? "吃"
            : meld.type === "pon"
              ? "碰"
              : "杠"
          : meld.type === "chi"
            ? "Chi"
            : meld.type === "pon"
              ? "Pon"
              : "Kan";

      return `${label} ${meld.tiles.join(" ")}`;
    })
    .join(" | ");
}

function formatWinType(type: string) {
  if (locale.value === "zh-CN") {
    return type === "tsumo" ? "自摸" : "荣和";
  }

  return type === "tsumo" ? "Tsumo" : "Ron";
}

function formatSelfAction(type: string) {
  if (type === "riichi") {
    return locale.value === "zh-CN" ? "立直" : "Riichi";
  }

  return locale.value === "zh-CN" ? "自摸" : "Tsumo";
}

function formatHandShape(shape: string) {
  if (locale.value === "zh-CN") {
    return shape === "chiitoitsu" ? "牌型: 七对子" : "牌型: 标准型";
  }

  return shape === "chiitoitsu" ? "Shape: Chiitoitsu" : "Shape: Standard";
}

function formatHan(totalHan: number) {
  return locale.value === "zh-CN" ? `番数: ${totalHan}` : `Han: ${totalHan}`;
}

function formatYakuList(yaku: Array<{ code: string; han: number }>) {
  if (!yaku.length) {
    return locale.value === "zh-CN" ? "役种: 无" : "Yaku: None";
  }

  const labels = yaku.map((item) => `${formatYakuName(item.code)} ${item.han}`);
  return locale.value === "zh-CN"
    ? `役种: ${labels.join(" / ")}`
    : `Yaku: ${labels.join(" / ")}`;
}

function formatYakuName(code: string) {
  if (locale.value === "zh-CN") {
    switch (code) {
      case "menzen_tsumo":
        return "门前清自摸";
      case "tanyao":
        return "断幺九";
      case "toitoi":
        return "对对和";
      case "chiitoitsu":
        return "七对子";
      case "riichi":
        return "立直";
      case "ippatsu":
        return "一发";
      case "pinfu":
        return "平和";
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
