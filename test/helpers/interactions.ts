import { Buffer } from "node:buffer";

import { exports } from "cloudflare:workers";
import type { ChannelType } from "discord-api-types/v10";
import { ApplicationCommandType, ComponentType, InteractionType } from "discord-api-types/v10";

import { discordTestPrivateKey } from "./keys.ts";

export const GUILD_ID = "100000000000000001";
export const CHANNEL_ID = "200000000000000002";

// WebCrypto only imports Ed25519 private keys wrapped in PKCS #8, so the raw key needs this DER header.
const PKCS8_ED25519_HEADER = "302e020100300506032b657004220420";

const privateKey = await crypto.subtle.importKey(
	"pkcs8",
	Buffer.from(PKCS8_ED25519_HEADER + discordTestPrivateKey, "hex"),
	{ name: "Ed25519" },
	false,
	["sign"],
);

export async function sign(body: string, timestamp: string): Promise<string> {
	const signature = await crypto.subtle.sign(
		{ name: "Ed25519" },
		privateKey,
		new TextEncoder().encode(timestamp + body),
	);
	return Buffer.from(signature).toString("hex");
}

/** Sends an interaction to the Worker, signed the way Discord signs it. */
export async function sendInteraction(interaction: object): Promise<Response> {
	const body = JSON.stringify({ id: "1", application_id: "2", token: "interaction-token", version: 1, ...interaction });
	const timestamp = "1700000000";

	return exports.default.fetch("https://seconds-boy.test/", {
		method: "POST",
		headers: {
			"content-type": "application/json",
			"x-signature-ed25519": await sign(body, timestamp),
			"x-signature-timestamp": timestamp,
		},
		body,
	});
}

export function commandInteraction(name: string, context: object = { guild_id: GUILD_ID }) {
	return {
		type: InteractionType.ApplicationCommand,
		data: { id: "3", type: ApplicationCommandType.ChatInput, name },
		...context,
	};
}

export function channelSelectInteraction(
	customId: string,
	channel: { id: string; type: ChannelType },
	context: object = { guild_id: GUILD_ID },
) {
	return {
		type: InteractionType.MessageComponent,
		data: {
			component_type: ComponentType.ChannelSelect,
			custom_id: customId,
			values: [channel.id],
			resolved: { channels: { [channel.id]: channel } },
		},
		...context,
	};
}

export function modalInteraction(customId: string, fields: Record<string, string>, context: object) {
	return {
		type: InteractionType.ModalSubmit,
		data: {
			custom_id: customId,
			components: Object.entries(fields).map(([fieldId, value]) => ({
				type: ComponentType.Label,
				component: { type: ComponentType.TextInput, custom_id: fieldId, value },
			})),
		},
		...context,
	};
}
