<template>
  <section class="login-hero">
    <div class="login-card">
      <div class="login-copy">
        <p class="eyebrow">{{ t.login.eyebrow }}</p>
        <h2>{{ t.login.title }}</h2>
        <p class="login-description">{{ t.login.description }}</p>
        <div class="login-badges">
          <span class="badge">{{ t.login.badgeFast }}</span>
          <span class="badge">{{ t.login.badgeFriends }}</span>
          <span class="badge">{{ t.login.badgePrototype }}</span>
        </div>
        <ul class="feature-list">
          <li>{{ t.login.featureRealtime }}</li>
          <li>{{ t.login.featureRooms }}</li>
          <li>{{ t.login.featureBilingual }}</li>
        </ul>
        <div class="login-showcase">
          <div class="showcase-card">
            <strong>{{ t.login.showcaseRoom }}</strong>
            <span>{{ t.login.showcaseRoomValue }}</span>
          </div>
          <div class="showcase-card">
            <strong>{{ t.login.showcaseMode }}</strong>
            <span>{{ t.login.showcaseModeValue }}</span>
          </div>
          <div class="showcase-card">
            <strong>{{ t.login.showcaseSync }}</strong>
            <span>{{ t.login.showcaseSyncValue }}</span>
          </div>
        </div>
      </div>

      <div class="login-form">
        <div class="profile-preview">
          <div class="avatar-preview">{{ avatarText }}</div>
          <div class="preview-copy">
            <strong>{{ previewName }}</strong>
            <span>{{ t.login.previewHint }}</span>
          </div>
        </div>

        <div class="field">
          <label for="nickname">{{ t.login.nicknameLabel }}</label>
          <input
            id="nickname"
            v-model="nickname"
            :placeholder="t.login.nicknamePlaceholder"
            maxlength="20"
            @keyup.enter="handleGuestLogin"
          />
        </div>

        <div class="suggestion-row">
          <button
            v-for="preset in nicknamePresets"
            :key="preset"
            class="preset-button"
            type="button"
            @click="nickname = preset"
          >
            {{ preset }}
          </button>
        </div>

        <button type="button" :disabled="isSubmitting" @click="handleGuestLogin">
          {{ isSubmitting ? t.login.loggingIn : t.login.guestButton }}
        </button>

        <p class="login-helper">{{ t.login.helper }}</p>
        <div class="login-footnote">
          <span>{{ t.login.footnoteSecure }}</span>
          <span>{{ t.login.footnoteFlow }}</span>
        </div>
        <p v-if="errorMessage" class="error-text">{{ errorMessage }}</p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "../i18n";
import { useSessionStore } from "../stores/session";

const { t } = useI18n();
const router = useRouter();
const sessionStore = useSessionStore();

const nickname = ref(sessionStore.preferredNickname);
const isSubmitting = ref(false);
const errorMessage = ref("");
const nicknamePresets = computed(() => t.value.login.presets);
const previewName = computed(() => nickname.value.trim() || t.value.login.defaultPreviewName);
const avatarText = computed(() => {
  const value = previewName.value.trim();
  return value.slice(0, 2).toUpperCase();
});

async function handleGuestLogin() {
  isSubmitting.value = true;
  errorMessage.value = "";

  try {
    await sessionStore.loginAsGuest(nickname.value);
    await router.push("/lobby");
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : t.value.login.defaultError;
  } finally {
    isSubmitting.value = false;
  }
}
</script>
