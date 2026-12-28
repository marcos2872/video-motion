// Configurable LLM provider (OpenAI-compatible Chat Completions).
// No provider is hard-coupled; if no env vars are configured, callers use
// their deterministic offline fallback.
export function getLlmConfig(env = process.env) {
  const baseUrl = env.LLM_BASE_URL || "";
  const apiKey = env.LLM_API_KEY || "";
  const model = env.LLM_MODEL || "";
  if (!baseUrl || !model) return null;
  return {
    baseUrl: baseUrl.replace(/\/$/, ""),
    apiKey,
    model,
    timeoutMs: Number(env.LLM_TIMEOUT_MS || 20000),
    inputCostPer1k: Number(env.LLM_COST_INPUT_PER_1K || 0),
    outputCostPer1k: Number(env.LLM_COST_OUTPUT_PER_1K || 0),
  };
}

export class LlmError extends Error {
  constructor(message, cause) {
    super(message);
    this.name = "LlmError";
    this.cause = cause;
  }
}

export async function chatJson({ config, system, user, fetchImpl = globalThis.fetch }) {
  if (!config) throw new LlmError("LLM provider not configured");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs || 20000);
  try {
    const res = await fetchImpl(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(config.apiKey ? { authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new LlmError(`LLM HTTP ${res.status}: ${text.slice(0, 200)}`);
    }
    const json = await res.json();
    const content = json.choices?.[0]?.message?.content;
    if (!content) throw new LlmError("LLM response without content");
    let data;
    try {
      data = JSON.parse(content);
    } catch (error) {
      throw new LlmError("LLM response is not valid JSON", error);
    }
    const usage = {
      prompt_tokens: json.usage?.prompt_tokens || 0,
      completion_tokens: json.usage?.completion_tokens || 0,
      total_tokens: json.usage?.total_tokens || 0,
    };
    const cost =
      (usage.prompt_tokens / 1000) * (config.inputCostPer1k || 0) +
      (usage.completion_tokens / 1000) * (config.outputCostPer1k || 0);
    return { data, usage, cost, provider: json.model || config.model };
  } catch (error) {
    if (error instanceof LlmError) throw error;
    throw new LlmError(`LLM request failed: ${error.message}`, error);
  } finally {
    clearTimeout(timer);
  }
}
