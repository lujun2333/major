import { createRouter, createWebHistory } from "vue-router";
import GameView from "../views/GameView.vue";
import LoginView from "../views/LoginView.vue";
import LobbyView from "../views/LobbyView.vue";
import TestLabView from "../views/TestLabView.vue";
import RoomView from "../views/RoomView.vue";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", redirect: "/login" },
    { path: "/login", component: LoginView },
    { path: "/lobby", component: LobbyView },
    { path: "/room/:roomId?", component: RoomView },
    { path: "/game/:roomId", component: GameView },
    { path: "/test-lab", component: TestLabView }
  ]
});

router.beforeEach((to) => {
  const hasSession = Boolean(localStorage.getItem("major-session"));
  const isPublicPage = to.path === "/login";

  if (!hasSession && !isPublicPage) {
    return "/login";
  }

  if (hasSession && to.path === "/login") {
    return "/lobby";
  }
});
