<template>
  <div class="shell">
    <header class="topbar">
      <div>
        <p class="eyebrow">{{ t.app.eyebrow }}</p>
        <h1>{{ t.app.title }}</h1>
        <p class="subtitle">{{ t.app.online }}</p>
      </div>
      <div class="actions">
        <nav v-if="sessionStore.session" class="nav">
          <RouterLink to="/lobby">{{ t.app.lobby }}</RouterLink>
          <RouterLink :to="roomLink">{{ t.app.room }}</RouterLink>
          <RouterLink v-if="roomStore.room?.status === 'playing'" :to="gameLink">{{ t.app.game }}</RouterLink>
          <RouterLink to="/test-lab">{{ t.app.testLab }}</RouterLink>
        </nav>
        <span v-if="sessionStore.session" class="session-chip">
          {{ sessionStore.session.nickname }}
        </span>
        <button
          v-if="sessionStore.session"
          class="ghost-button"
          type="button"
          @click="handleLogout"
        >
          {{ t.app.logout }}
        </button>
        <button class="locale-button" type="button" @click="toggleLocale">
          {{ t.app.switchLabel }}
        </button>
      </div>
    </header>
    <main class="content">
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "./i18n";
import { useRoomStore } from "./stores/room";
import { useSessionStore } from "./stores/session";

const { t, toggleLocale } = useI18n();
const router = useRouter();
const sessionStore = useSessionStore();
const roomStore = useRoomStore();
const roomLink = computed(() =>
  roomStore.room?.roomId ? `/room/${roomStore.room.roomId}` : "/room"
);
const gameLink = computed(() =>
  roomStore.room?.roomId ? `/game/${roomStore.room.roomId}` : "/lobby"
);

async function handleLogout() {
  sessionStore.logout();
  roomStore.$reset();
  await router.push("/login");
}
</script>
