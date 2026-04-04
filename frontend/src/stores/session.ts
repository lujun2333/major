import { defineStore } from "pinia";
import { createGuestSession, type GuestSession } from "../lib/api";

const STORAGE_KEY = "major-session";
const NICKNAME_KEY = "major-last-nickname";

export const useSessionStore = defineStore("session", {
  state: () => ({
    session: loadSession() as GuestSession | null,
    preferredNickname: localStorage.getItem(NICKNAME_KEY) ?? ""
  }),
  actions: {
    async ensureSession() {
      if (this.session) {
        return this.session;
      }

      const session = await createGuestSession(this.preferredNickname || undefined);
      this.session = session;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      return session;
    },
    async loginAsGuest(nickname?: string) {
      const trimmedNickname = nickname?.trim() ?? "";
      this.preferredNickname = trimmedNickname;

      if (trimmedNickname) {
        localStorage.setItem(NICKNAME_KEY, trimmedNickname);
      } else {
        localStorage.removeItem(NICKNAME_KEY);
      }

      const session = await createGuestSession(trimmedNickname || undefined);
      this.session = session;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      return session;
    },
    logout() {
      this.session = null;
      localStorage.removeItem(STORAGE_KEY);
    }
  }
});

function loadSession() {
  const raw = localStorage.getItem(STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as GuestSession;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}
