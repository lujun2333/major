<template>
  <div class="shell">
    <header class="topbar">
      <div>
        <p class="eyebrow">MVP Scaffold</p>
        <h1>Mahjong Web</h1>
      </div>
      <nav class="nav">
        <RouterLink to="/">Lobby</RouterLink>
        <RouterLink to="/room">Room</RouterLink>
      </nav>
    </header>
    <main class="content">
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
</script>
