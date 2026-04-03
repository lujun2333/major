# Mahjong Web Project

Current workspace structure:

- `frontend/`: Vue 3 + Vite scaffold
- `backend/`: Fastify + Socket.IO scaffold
- `shared/`: shared types

Current target flow:

1. guest login
2. create room
3. join room
4. sync room state

Install dependencies with:

```powershell
npm.cmd install
```

Run development servers with:

```powershell
npm.cmd --workspace backend run dev
npm.cmd --workspace frontend run dev
```
