import { z } from "zod";

const schema = z.object({
  DISCORD_TOKEN: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  GUILD_ID: z.string().min(1),
  WEB_BASE_URL: z.string().url().default("http://localhost:3000"),
  STAFF_CHANNEL_ID: z.string().min(1).default("740253788924936264"),
  XP_BOOST_ROLE_ID: z.string().optional(),
});

export type Env = z.infer<typeof schema>;
export const loadEnv = (source: NodeJS.ProcessEnv = process.env): Env => schema.parse(source);
