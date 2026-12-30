import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client";
import { DATABASE_PATH } from "./config";

export type Db = PrismaClient;

export function createDb(path: string): Db {
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${path}` }) });
}

let shared: Db | undefined;

/** One client for the whole server, created on first use. */
export function getDb(): Db {
  return (shared ??= createDb(DATABASE_PATH));
}