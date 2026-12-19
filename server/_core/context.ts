import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { sdk } from "./sdk";
import { getVisitorUser } from "../db";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    // No session: the app is open to anyone, so visitors share one anonymous workspace user.
    user = null;
  }

  if (!user) {
    user = await getVisitorUser();
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
