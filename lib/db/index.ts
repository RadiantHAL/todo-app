import { drizzle } from "drizzle-orm/libsql";
import * as schema from "../db/schema";

export const db = drizzle({
  connection: {
    url: process.env.DATABASE_URL!,
    ...(process.env.DATABASE_AUTH_TOKEN
      ? { authToken: process.env.DATABASE_AUTH_TOKEN }
      : {}),
  },
  schema,
});
