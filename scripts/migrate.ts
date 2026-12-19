// Applies the checked-in migrations to the configured database
// (TURSO_DATABASE_URL + TURSO_AUTH_TOKEN, or DATABASE_URL for other hosts).
import { config } from "dotenv";
config({ path: ".env.local" });
config();
import { migrate } from "drizzle-orm/libsql/migrator";
import { getDb } from "../server/db";

const db = await getDb();
if (!db) throw new Error("No database URL configured (TURSO_DATABASE_URL or DATABASE_URL).");
await migrate(db, { migrationsFolder: "./drizzle" });
console.log("Migrations applied.");
process.exit(0);
