import { CDNRoutes, ImageFormat, RouteBases } from "discord-api-types/v10";
import type { DefaultUserAvatarAssets, APIInteractionGuildMember } from "discord-api-types/v10";

export default function getAvatarUrl(guildId: string, { user, avatar }: APIInteractionGuildMember): string {
	if (avatar) return RouteBases.cdn + CDNRoutes.guildMemberAvatar(guildId, user.id, avatar, ImageFormat.PNG);
	if (user.avatar) return RouteBases.cdn + CDNRoutes.userAvatar(user.id, user.avatar, ImageFormat.PNG);

	// oxlint-disable-next-line typescript/no-unsafe-type-assertion
	const index = Number((BigInt(user.id) >> 22n) % 6n) as DefaultUserAvatarAssets;
	return RouteBases.cdn + CDNRoutes.defaultUserAvatar(index);
}
