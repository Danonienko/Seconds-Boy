export interface DiscordConfig {
	readonly apps: Record<string, DiscordApp>;
}

export interface DiscordApp {
	readonly id: string;
	readonly publicKey: string;
}

const discordConfig: DiscordConfig = {
	apps: {
		development: {
			id: "1582497574072361072",
			publicKey: "d64e03b56d2fa080e37cb9fb4897b5307eb9cebf42109e8f58332b6173cdd45f",
		},
		preview: {
			id: "1587539239900553248",
			publicKey: "67263ef60ace2741411519de000a38d8c048c070961374b453cbbaec5d42c6d2",
		},
		production: {
			id: "1582018452569333792",
			publicKey: "9ef65650dd4b8e829719744a2b9ee1398d59af49a28e38a35056de84e3c9ac8d",
		},
		test: {
			id: "0123456789012345679",
			publicKey: "cb34102121c787e1f123b043edf3d6d1c9f0dfb12693f24bbc3e99177257f1a2",
		},
	},
} as const;

export default discordConfig;
