<template>
  <section class="panel">
    <h2>{{ t.lobby.title }}</h2>
    <p>{{ t.lobby.intro }}</p>
    <div class="meta">
      <span>{{ t.lobby.currentUser }}: {{ sessionLabel }}</span>
    </div>
    <div class="grid">
      <article class="panel">
        <h3>{{ t.lobby.createTitle }}</h3>
        <p>{{ t.lobby.createDesc }}</p>
        <div class="button-row">
          <button type="button" :disabled="roomStore.isBusy" @click="handleCreateRoom">
            {{ t.lobby.createButton }}
          </button>
        </div>
      </article>
      <article class="panel">
        <h3>{{ t.lobby.joinTitle }}</h3>
        <p>{{ t.lobby.joinDesc }}</p>
        <div class="field">
          <label for="room-code">{{ t.lobby.roomCodeLabel }}</label>
          <input
            id="room-code"
            v-model.trim="roomCode"
            :placeholder="t.lobby.roomCodePlaceholder"
            @keyup.enter="handleJoinRoom"
          />
        </div>
        <div class="button-row">
          <button type="button" :disabled="roomStore.isBusy || !roomCode" @click="handleJoinRoom">
            {{ t.lobby.joinButton }}
          </button>
        </div>
      </article>
    </div>
    <p v-if="roomStore.isBusy" class="status-text">{{ t.lobby.loading }}</p>
    <p v-if="roomStore.error" class="error-text">{{ t.lobby.errorPrefix }}: {{ roomStore.error }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "../i18n";
import { useRoomStore } from "../stores/room";
import { useSessionStore } from "../stores/session";

const { t } = useI18n();
const router = useRouter();
const roomStore = useRoomStore();
const sessionStore = useSessionStore();
const roomCode = ref("");
const sessionLabel = computed(
  () => sessionStore.session?.nickname ?? "-"
);

async function handleCreateRoom() {
  const room = await roomStore.createRoom();
  await router.push(`/room/${room.roomId}`);
}

async function handleJoinRoom() {
  if (!roomCode.value) {
    return;
  }

  const room = await roomStore.enterRoom(roomCode.value);
  await router.push(`/room/${room.roomId}`);
}
</script>
