// Build config (docs/remote-access.md, Accounts). Values come from app.config.ts `extra`
// (read when Metro starts or the app is built), or EXPO_PUBLIC_* inlined into the bundle.
import Constants from 'expo-constants';
import { parseConnectConfig, type Build } from './config-check.ts';

export type { Build };

const extra = (Constants.expoConfig?.extra ?? {}) as { relayUrl?: string; githubClientId?: string };
const parsed = parseConnectConfig(
  process.env.EXPO_PUBLIC_VENKYCODE_RELAY_URL || extra.relayUrl,
  process.env.EXPO_PUBLIC_VENKYCODE_GITHUB_CLIENT_ID || extra.githubClientId,
);

/** Why Connect is off in this build, or '' when it is configured. */
export const configProblem = parsed.problem;

export const build: Build | null = parsed.build;
export const NOT_CONFIGURED = 'VENKY Code Connect is not configured in this build.';
