import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { database } from "@/database";
import * as schema from "@/database/schema";

export const auth = betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    emailAndPassword: {
        enabled: true,
    },
    database: drizzleAdapter(database, {
        provider: "pg",
        schema,
    }),
    // Per-IP limits on the auth API, stored in the `rate_limit` table so they hold across
    // serverless instances (memory storage would reset per Vercel function instance).
    rateLimit: {
        enabled: true,
        storage: "database",
        window: 60,
        max: 100,
        customRules: {
            "/sign-in/email": { window: 60, max: 5 },
            "/sign-up/email": { window: 10 * 60, max: 5 },
        },
    },
    plugins: [nextCookies()],
});
