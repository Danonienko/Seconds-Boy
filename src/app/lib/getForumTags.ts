import { ChannelType } from "discord-api-types/v10";
import type { createRest } from "discord-hono";

export default async function getForumTags(rest: ReturnType<typeof createRest>, channelId: string) {
	const response = await rest("GET", "/channels/{channel.id}", [channelId]);
	const body = await response.text();

	if (!response.ok) {
		console.error(body);
		return null;
	}

	const parsed = await response.json();
	if (parsed.type !== ChannelType.GuildForum) return null;

	// TODO: Finis this
}
