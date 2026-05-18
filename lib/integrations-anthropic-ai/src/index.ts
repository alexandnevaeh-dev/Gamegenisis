export { anthropic } from "./client";
export { batchProcess, batchProcessWithSSE, isRateLimitError, type BatchOptions } from "./batch";

import Anthropic from "@anthropic-ai/sdk";
export function createAnthropicClient(opts: { apiKey: string; baseURL?: string }): Anthropic {
  return new Anthropic({ apiKey: opts.apiKey, baseURL: opts.baseURL });
}
