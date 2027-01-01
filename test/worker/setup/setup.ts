import { applyD1Migrations, reset } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, beforeEach, inject, vi } from "vitest";

beforeEach(async () => {
	await applyD1Migrations(env.DATABASE, inject("d1Migrations"));

	// Tests that expect a call to Discord must mock its response.
	vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Unexpected outbound request"));
});

afterEach(async () => {
	vi.restoreAllMocks();
	await reset();
});
