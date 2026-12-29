import ping from "#app/features/ping.ts";

import recommendation from "./recommendation/index.ts";

const features = [ping, ...recommendation] as const;

export default features;
