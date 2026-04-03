<template>
  <section class="panel">
    <h2>Room</h2>
    <p>This page is the landing place for the first multiplayer flow.</p>
    <div class="grid">
      <article class="seat" v-for="seat in seats" :key="seat.position">
        <strong>{{ seat.position }}</strong>
        <p>{{ seat.player }}</p>
        <small>{{ seat.status }}</small>
      </article>
    </div>
    <div class="button-row" style="margin-top: 20px">
      <button type="button">Ready</button>
      <button type="button">Start Game</button>
    </div>
  </section>
</template>

<script setup lang="ts">
const seats = [
  { position: "East", player: "You", status: "Not Ready" },
  { position: "South", player: "Waiting", status: "Empty" },
  { position: "West", player: "Waiting", status: "Empty" },
  { position: "North", player: "Waiting", status: "Empty" }
];
</script>
