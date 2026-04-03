import { createRouter, createWebHistory } from "vue-router";
import LobbyView from "../views/LobbyView.vue";
import RoomView from "../views/RoomView.vue";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", component: LobbyView },
    { path: "/room", component: RoomView }
  ]
});
