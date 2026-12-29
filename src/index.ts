import discord from "#app/index.ts";

export default { fetch: discord.fetch } satisfies ExportedHandler<Env>;
