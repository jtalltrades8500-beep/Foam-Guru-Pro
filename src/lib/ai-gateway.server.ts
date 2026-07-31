import { gateway } from "ai";

/**
 * Server-only model access for Foam Guru AI.
 *
 * In Vercel deployments the AI SDK uses the project's OIDC identity automatically.
 * For local development or other hosting, set AI_GATEWAY_API_KEY instead.
 * Neither credential is exposed to the browser.
 */
export const FOAM_GURU_MODEL = "anthropic/claude-sonnet-5";

export function foamGuruModel() {
  return gateway(FOAM_GURU_MODEL);
}

export const foamGuruGatewayOptions = (feature: string) => ({
  gateway: {
    tags: ["app:foam-guru-pro", `feature:${feature}`],
  },
});
