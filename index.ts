// Vercel entry: Vercel's Express support runs the default-exported app as a
// Vercel Function. The client build in public/ is served by Vercel's CDN.
// Local `pnpm dev` / `pnpm start` use server/_core/index.ts, which calls listen().
import { createApp } from "./server/_core/app";

export default createApp();
