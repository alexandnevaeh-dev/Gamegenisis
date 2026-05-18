import {
  anthropic as defaultAnthropic,
  createAnthropicClient,
} from "@workspace/integrations-anthropic-ai";

export type ProviderId = "anthropic" | "openai" | "gemini" | "openrouter";

export interface ModelDescriptor {
  id: string;
  provider: ProviderId;
  name: string;
  capabilities: string[];
  isDefault: boolean;
  requiresKey: boolean;
}

export const AVAILABLE_MODELS: ModelDescriptor[] = [
  {
    id: "claude-sonnet-4-6",
    provider: "anthropic",
    name: "Claude Sonnet 4.6",
    capabilities: ["planner", "narrative", "world", "code", "audio", "assets"],
    isDefault: true,
    requiresKey: false,
  },
  {
    id: "claude-opus-4-7",
    provider: "anthropic",
    name: "Claude Opus 4.7",
    capabilities: ["planner", "narrative", "world", "code"],
    isDefault: false,
    requiresKey: false,
  },
  {
    id: "claude-haiku-4-5",
    provider: "anthropic",
    name: "Claude Haiku 4.5",
    capabilities: ["planner", "narrative", "world", "assets"],
    isDefault: false,
    requiresKey: false,
  },
  {
    id: "claude-3-5-sonnet-20241022",
    provider: "anthropic",
    name: "Claude 3.5 Sonnet (BYOK)",
    capabilities: ["planner", "narrative", "world", "code", "audio", "assets"],
    isDefault: false,
    requiresKey: true,
  },
  {
    id: "claude-3-5-haiku-20241022",
    provider: "anthropic",
    name: "Claude 3.5 Haiku (BYOK)",
    capabilities: ["planner", "narrative", "world", "assets"],
    isDefault: false,
    requiresKey: true,
  },
  {
    id: "gpt-4o",
    provider: "openai",
    name: "GPT-4o (BYOK)",
    capabilities: ["planner", "narrative", "world", "code", "audio", "assets"],
    isDefault: false,
    requiresKey: true,
  },
  {
    id: "gpt-4o-mini",
    provider: "openai",
    name: "GPT-4o Mini (BYOK)",
    capabilities: ["narrative", "world", "audio", "assets"],
    isDefault: false,
    requiresKey: true,
  },
  {
    id: "gpt-5",
    provider: "openai",
    name: "GPT-5 (BYOK)",
    capabilities: ["planner", "narrative", "world", "code", "audio", "assets"],
    isDefault: false,
    requiresKey: true,
  },
  {
    id: "gemini-2.5-pro",
    provider: "gemini",
    name: "Gemini 2.5 Pro (BYOK)",
    capabilities: ["planner", "narrative", "world", "code", "audio", "assets"],
    isDefault: false,
    requiresKey: true,
  },
  {
    id: "gemini-2.5-flash",
    provider: "gemini",
    name: "Gemini 2.5 Flash (BYOK)",
    capabilities: ["narrative", "world", "audio", "assets"],
    isDefault: false,
    requiresKey: true,
  },
  {
    id: "openrouter/auto",
    provider: "openrouter",
    name: "OpenRouter Auto (BYOK)",
    capabilities: ["planner", "narrative", "world", "code", "audio", "assets"],
    isDefault: false,
    requiresKey: true,
  },
  {
    id: "deepseek/deepseek-chat",
    provider: "openrouter",
    name: "DeepSeek Chat via OpenRouter (BYOK)",
    capabilities: ["planner", "narrative", "world", "code"],
    isDefault: false,
    requiresKey: true,
  },
  {
    id: "meta-llama/llama-3.3-70b-instruct",
    provider: "openrouter",
    name: "Llama 3.3 70B via OpenRouter (BYOK)",
    capabilities: ["narrative", "world", "code"],
    isDefault: false,
    requiresKey: true,
  },
];

export function findModel(id: string): ModelDescriptor | undefined {
  return AVAILABLE_MODELS.find((m) => m.id === id);
}

/**
 * Custom keys map. Keys may be:
 *   - provider id ("anthropic" | "openai" | "gemini" | "openrouter") => API key
 *   - "<provider>BaseUrl" => override base URL (anthropic supported)
 */
export type CustomKeys = Record<string, string>;

export interface CompletionRequest {
  modelId: string;
  prompt: string;
  maxTokens?: number;
  customKeys?: CustomKeys;
}

export interface CompletionResult {
  text: string;
  truncated: boolean;
}

export async function getCompletion(
  req: CompletionRequest,
): Promise<CompletionResult> {
  const { modelId, prompt, customKeys = {} } = req;
  const maxTokens = req.maxTokens ?? 16384;
  const model = findModel(modelId);

  // Fall back to anthropic if model id is unknown (backward compat).
  const provider: ProviderId = model?.provider ?? "anthropic";

  if (model?.requiresKey && !customKeys[provider]) {
    throw new Error(
      `Model "${modelId}" requires a ${provider} API key. Add one in Settings → API Keys.`,
    );
  }

  switch (provider) {
    case "anthropic":
      return runAnthropic(modelId, prompt, maxTokens, customKeys);
    case "openai":
      return runOpenAI(modelId, prompt, maxTokens, customKeys);
    case "gemini":
      return runGemini(modelId, prompt, maxTokens, customKeys);
    case "openrouter":
      return runOpenRouter(modelId, prompt, maxTokens, customKeys);
  }
}

async function runAnthropic(
  modelId: string,
  prompt: string,
  maxTokens: number,
  customKeys: CustomKeys,
): Promise<CompletionResult> {
  const userKey = customKeys.anthropic;
  const userBase = customKeys.anthropicBaseUrl;
  const client = userKey
    ? createAnthropicClient({
        apiKey: userKey,
        baseURL: userBase || "https://api.anthropic.com",
      })
    : defaultAnthropic;

  const res = await client.messages.create({
    model: modelId,
    max_tokens: maxTokens,
    messages: [{ role: "user", content: prompt }],
  });

  const block = res.content[0];
  const text = block && block.type === "text" ? block.text : "{}";
  return { text, truncated: res.stop_reason === "max_tokens" };
}

async function runOpenAI(
  modelId: string,
  prompt: string,
  maxTokens: number,
  customKeys: CustomKeys,
): Promise<CompletionResult> {
  const key = customKeys.openai;
  const base = customKeys.openaiBaseUrl || "https://api.openai.com/v1";
  const r = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: modelId,
      max_tokens: maxTokens,
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    }),
  });
  if (!r.ok) throw new Error(`OpenAI error ${r.status}: ${await r.text()}`);
  const data = (await r.json()) as {
    choices: { message: { content: string }; finish_reason: string }[];
  };
  const choice = data.choices?.[0];
  return {
    text: choice?.message?.content ?? "{}",
    truncated: choice?.finish_reason === "length",
  };
}

async function runGemini(
  modelId: string,
  prompt: string,
  maxTokens: number,
  customKeys: CustomKeys,
): Promise<CompletionResult> {
  const key = customKeys.gemini;
  const base =
    customKeys.geminiBaseUrl ||
    "https://generativelanguage.googleapis.com/v1beta";
  const url = `${base}/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(key)}`;
  const r = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: maxTokens,
        responseMimeType: "application/json",
      },
    }),
  });
  if (!r.ok) throw new Error(`Gemini error ${r.status}: ${await r.text()}`);
  const data = (await r.json()) as {
    candidates?: {
      content?: { parts?: { text?: string }[] };
      finishReason?: string;
    }[];
  };
  const cand = data.candidates?.[0];
  const text = cand?.content?.parts?.map((p) => p.text ?? "").join("") ?? "{}";
  return { text, truncated: cand?.finishReason === "MAX_TOKENS" };
}

async function runOpenRouter(
  modelId: string,
  prompt: string,
  maxTokens: number,
  customKeys: CustomKeys,
): Promise<CompletionResult> {
  const key = customKeys.openrouter;
  const base = customKeys.openrouterBaseUrl || "https://openrouter.ai/api/v1";
  const r = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
      "HTTP-Referer": "https://metroidforge.replit.app",
      "X-Title": "MetroidForge AI",
    },
    body: JSON.stringify({
      model: modelId,
      max_tokens: maxTokens,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!r.ok) throw new Error(`OpenRouter error ${r.status}: ${await r.text()}`);
  const data = (await r.json()) as {
    choices: { message: { content: string }; finish_reason: string }[];
  };
  const choice = data.choices?.[0];
  return {
    text: choice?.message?.content ?? "{}",
    truncated: choice?.finish_reason === "length",
  };
}
