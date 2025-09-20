import { defineConfig } from "drizzle-kit";

// Use PostgreSQL in production, SQLite in development
const isProduction = process.env.NODE_ENV === 'production';
const databaseUrl = process.env.DATABASE_URL;

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: isProduction && databaseUrl ? "postgresql" : "sqlite",
  dbCredentials: isProduction && databaseUrl ? {
    url: databaseUrl,
  } : {
    url: "rosae.db",
  },
});
