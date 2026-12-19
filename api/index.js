// Vercel Function for every /api/* route (see the rewrites in vercel.json).
// server.mjs is the esbuild bundle of server/_core/vercel.ts produced by the
// buildCommand; the client in public/ is served as static output.
export { default } from "../server.mjs";
