import type { FastifyInstance } from "fastify";

export function registerHealthRoutes(app: FastifyInstance) {
  app.get("/health", async () => {
    return {
      ok: true,
      service: "backend"
    };
  });

  app.post("/api/auth/guest", async () => {
    return {
      userId: "u_demo_001",
      nickname: "Guest_001",
      token: "dev-token"
    };
  });

  app.post("/api/rooms", async () => {
    return {
      roomId: "R12345"
    };
  });
}
