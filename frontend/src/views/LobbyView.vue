<template>
  <section class="panel">
    <h2>Lobby</h2>
    <p>First, we run through guest login, room creation, room join, and room state sync.</p>
    <div class="grid">
      <article class="panel">
        <h3>Create Room</h3>
        <p>This area will connect to POST /api/rooms or room:create next.</p>
        <div class="button-row">
          <button type="button">Create Tonpuu Room</button>
        </div>
      </article>
      <article class="panel">
        <h3>Join Room</h3>
        <p>Friends can enter the same room with a room code.</p>
        <input placeholder="Room code, e.g. R12345" />
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
</script>
