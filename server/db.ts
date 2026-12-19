import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/libsql";
import { InsertUser, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

/** Turso's integration provides TURSO_DATABASE_URL; DATABASE_URL is the fallback for other hosts. */
function databaseUrl() {
  return process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL || "";
}

// DATABASE_URL is a libSQL/Turso URL (libsql://…, https://… or file:…); TURSO_AUTH_TOKEN is required for remote Turso databases.

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && databaseUrl()) {
    try {
      _db = drizzle({ connection: { url: databaseUrl(), authToken: process.env.TURSO_AUTH_TOKEN } });
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onConflictDoUpdate({
      target: users.openId,
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// TODO: add feature queries here as your schema grows.

export const VISITOR_OPEN_ID = "public-visitor";

/** The shared user that every anonymous visitor acts as. Created on first use. */
export async function getVisitorUser() {
  const db = await getDb();
  if (!db) return null;
  let user = await getUserByOpenId(VISITOR_OPEN_ID);
  if (!user) {
    await upsertUser({ openId: VISITOR_OPEN_ID, name: "Visitor", lastSignedIn: new Date() });
    user = await getUserByOpenId(VISITOR_OPEN_ID);
  }
  return user ?? null;
}
