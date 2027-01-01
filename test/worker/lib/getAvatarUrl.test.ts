import { CDNRoutes, ImageFormat, RouteBases } from "discord-api-types/v10";
import type { APIInteractionGuildMember, DefaultUserAvatarAssets } from "discord-api-types/v10";
import { describe, expect, it } from "vitest";

import getAvatarUrl from "#app/lib/getAvatarUrl.ts";

import { GUILD_ID } from "../../helpers/interactions.ts";

function member(userId: string, avatars: { member?: string; user?: string }): APIInteractionGuildMember {
	return {
		user: { id: userId, username: "preston", discriminator: "0", global_name: null, avatar: avatars.user ?? null },
		avatar: avatars.member ?? null,
		roles: [],
		joined_at: "2026-01-01T00:00:00.000Z",
		deaf: false,
		mute: false,
		flags: 0,
		permissions: "0",
	};
}

describe("getAvatarUrl", () => {
	it("prefers the server avatar", () => {
		expect(getAvatarUrl(GUILD_ID, member("300", { member: "memberhash", user: "userhash" }))).toBe(
			RouteBases.cdn + CDNRoutes.guildMemberAvatar(GUILD_ID, "300", "memberhash", ImageFormat.PNG),
		);
	});

	it("falls back to the user avatar", () => {
		expect(getAvatarUrl(GUILD_ID, member("300", { user: "userhash" }))).toBe(
			RouteBases.cdn + CDNRoutes.userAvatar("300", "userhash", ImageFormat.PNG),
		);
	});

	// Discord picks the default avatar with (user_id >> 22) % 6.
	it.each<{ userId: string; index: DefaultUserAvatarAssets }>([
		{ userId: "4194303", index: 0 },
		{ userId: "4194304", index: 1 },
		{ userId: "20971520", index: 5 },
		{ userId: "25165824", index: 0 },
	])("uses default avatar $index for user $userId", ({ userId, index }) => {
		expect(getAvatarUrl(GUILD_ID, member(userId, {}))).toBe(RouteBases.cdn + CDNRoutes.defaultUserAvatar(index));
	});
});
