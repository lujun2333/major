<template>
  <section class="panel">
    <h2>{{ t.room.title }}</h2>
    <p v-if="room">{{ t.room.intro }}</p>
    <p v-else>{{ emptyStateText }}</p>
    <div v-if="room" class="meta">
      <span>{{ t.room.roomIdLabel }}: {{ room.roomId }}</span>
      <span>{{ t.room.ownerLabel }}: {{ ownerLabel }}</span>
      <span>{{ t.room.statusLabel }}: {{ roomStatusLabel }}</span>
      <span>{{ t.room.shareHint }}</span>
    </div>
    <div v-if="room" class="grid">
      <article class="seat" v-for="seat in seats" :key="seat.position">
        <strong>{{ seat.position }}</strong>
        <p>{{ seat.player }}</p>
        <small>{{ seat.status }}</small>
      </article>
    </div>
    <div v-if="room" class="button-row" style="margin-top: 20px">
      <button type="button" @click="roomStore.toggleReady()">{{ t.room.ready }}</button>
      <button type="button" :disabled="!canStart" @click="roomStore.startGame()">{{ t.room.start }}</button>
    </div>
    <p v-if="room" class="status-text">{{ readinessHint }}</p>
    <p v-if="roomStore.error" class="error-text">{{ roomStore.error }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useI18n } from "../i18n";
import { useRoomStore } from "../stores/room";
import { useSessionStore } from "../stores/session";

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const roomStore = useRoomStore();
const sessionStore = useSessionStore();

const room = computed(() => roomStore.room);
const currentUserId = computed(() => sessionStore.session?.userId ?? "");
const seats = computed(() => {
  const currentRoom = room.value;

  if (!currentRoom) {
    return t.value.room.seats;
  }

  return currentRoom.seats.map((seat) => ({
    position: formatPosition(seat.position),
    player: formatPlayer(seat.player?.nickname),
    status: seat.player ? (seat.ready ? readyLabel() : notReadyLabel()) : emptyLabel()
  }));
});

const isOwner = computed(
  () => Boolean(room.value) && room.value?.ownerUserId === currentUserId.value
);

const occupiedSeatCount = computed(
  () => room.value?.seats.filter((seat) => seat.player).length ?? 0
);

const allOccupiedReady = computed(() => {
  if (!room.value) {
    return false;
  }

  const occupiedSeats = room.value.seats.filter((seat) => seat.player);
  return occupiedSeats.length === 4 && occupiedSeats.every((seat) => seat.ready);
});

const canStart = computed(
  () => Boolean(room.value) && room.value?.status === "waiting" && isOwner.value && allOccupiedReady.value
);

const roomStatusLabel = computed(() =>
  room.value?.status === "playing" ? t.value.room.playingStatus : t.value.room.waitingStatus
);

const readinessHint = computed(() => {
  if (!room.value) {
    return "";
  }

  if (room.value.status === "playing") {
    return t.value.room.playingStatus;
  }

  if (allOccupiedReady.value) {
    return isOwner.value ? t.value.room.allReadyHint : t.value.room.startHintGuest;
  }

  if (occupiedSeatCount.value < 4) {
    return isOwner.value ? t.value.room.startHintOwner : t.value.room.startHintGuest;
  }

  return t.value.room.readyHint;
});

const ownerLabel = computed(() => {
  const currentRoom = room.value;

  if (!currentRoom) {
    return "-";
  }

  const ownerSeat = currentRoom.seats.find(
    (seat) => seat.player?.userId === currentRoom.ownerUserId
  );

  return formatPlayer(ownerSeat?.player?.nickname);
});

const emptyStateText = computed(() =>
  route.params.roomId ? t.value.room.waitingRoom : t.value.room.missingRoom
);

async function syncRoom(roomId: string) {
  await roomStore.hydrateRoom(roomId);
}

onMounted(async () => {
  const roomId = getRoomId(route.params.roomId);

  if (roomId) {
    await syncRoom(roomId);
  }
});

watch(
  () => route.params.roomId,
  async (nextRoomId) => {
    const roomId = getRoomId(nextRoomId);

    if (roomId && roomId !== room.value?.roomId) {
      await syncRoom(roomId);
    }
  }
);

watch(
  () => room.value?.status,
  async (status) => {
    const roomId = getRoomId(route.params.roomId);

    if (roomId && status === "playing") {
      await router.push(`/game/${roomId}`);
    }
  }
);

function getRoomId(roomId: string | string[] | undefined) {
  return Array.isArray(roomId) ? roomId[0] : roomId;
}

function formatPosition(position: string) {
  const map = {
    east: t.value.room.seats[0].position,
    south: t.value.room.seats[1].position,
    west: t.value.room.seats[2].position,
    north: t.value.room.seats[3].position
  };

  return map[position as keyof typeof map] ?? position;
}

function formatPlayer(name?: string) {
  if (!name) {
    return t.value.room.seats[1].player;
  }

  return name === sessionStore.session?.nickname ? `${name} (${t.value.room.you})` : name;
}

function readyLabel() {
  return t.value.room.ready;
}

function notReadyLabel() {
  return t.value.room.seats[0].status;
}

function emptyLabel() {
  return t.value.room.seats[1].status;
}
</script>
