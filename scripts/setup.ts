// Loads the sample data. The tables are created first by `prisma migrate deploy`.
import { readFileSync } from "node:fs";
import { DATABASE_PATH } from "../lib/config";
import { createDb } from "../lib/db";
import { seed } from "../lib/seed";

const db = createDb(DATABASE_PATH);
const count = await seed(db, JSON.parse(readFileSync("data/orders.json", "utf8")));
console.log(count ? `Loaded ${count} sample orders.` : "Database already has orders; left as is.");
await db.$disconnect();