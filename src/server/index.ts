import "dotenv/config";
import { Hono } from "hono";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { secureHeaders } from "hono/secure-headers";
import { logger } from "hono/logger";
import { gameRoute } from "./routes/game";
import { systemRoute } from "./routes/system";

const app = new Hono();

// 1. セキュリティヘッダ（XSS・クリックジャッキング対策）＆アクセスログ
app.use("*", logger());
app.use(
  "/api/*",
  secureHeaders()
);

// 2. APIルーティング
app.route("/api/game", gameRoute);
app.route("/api/system", systemRoute);

// 3. 本番環境（Render）ではViteのビルド済みフロントエンドを配信
if (process.env.NODE_ENV === "production") {
  app.use("/*", serveStatic({ root: "./dist/client" }));
  app.get("*", serveStatic({ path: "./dist/client/index.html" }));
}

const port = Number(process.env.PORT ?? 3000);
console.log(`Server running on http://localhost:${port}`);

serve(
  {
    fetch: app.fetch,
    port,
    hostname: "0.0.0.0",
  },
  (info) => {
    console.log(`Server running on http://${info.address}:${info.port}`);
  }
);

export default app;