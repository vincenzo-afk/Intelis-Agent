// Vercel entry, bundled to server.mjs by the buildCommand in vercel.json.
// Vercel runs the default-exported Express app as a Vercel Function and serves
// the client build in public/ (hashed /assets/*) from its CDN. The SPA shell is
// embedded at build time (esbuild --loader:.html=text) so client-side routes
// such as /reports render without the function needing the public/ folder.
// Local `pnpm dev` / `pnpm start` use server/_core/index.ts, which calls listen().
import express from "express";
import indexHtml from "../../public/index.html";
import { createApp } from "./app";

const app = express();
app.set("trust proxy", true);
app.use(createApp());
app.get(/^\/(?!api\/).*/, (_req, res) => {
  res.set("Cache-Control", "no-cache").type("html").send(indexHtml);
});

export default app;
