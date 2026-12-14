// One place for the Claude API call both blog scripts make: a single request
// with web search, streamed, resumed if the server pauses a long search turn.
import Anthropic from "@anthropic-ai/sdk";

// BLOG_MODEL swaps the model without a code change (for example
// claude-sonnet-5-5, which costs half as much per token).
const MODEL = process.env.BLOG_MODEL || "claude-opus-5-5";
const MAX_RESUMES = 5;

// Reads ANTHROPIC_API_KEY (or an `ant auth login` profile) from the environment.
const client = new Anthropic();

/**
 * Sends `messages` and returns the reply once Claude has finished.
 *
 * @returns {{ text: string, searchedUrls: Set<string>, content: object[], usage: object }}
 *   `usage.input_tokens` are billed in full (cache writes slightly more),
 *   `usage.cached_tokens` at a tenth.
 *   `text` is everything Claude wrote. `searchedUrls` are the pages its web
 *   searches returned. `content` is the reply to append to `messages` (as one
 *   assistant message) when asking for a revision.
 */
export async function askClaude({ system, messages, maxSearches = 5 }) {
  const conversation = [...messages];
  const reply = [];
  const searchedUrls = new Set();
  const usage = { input_tokens: 0, cached_tokens: 0, output_tokens: 0, searches: 0 };
  let container;

  for (let resumes = 0; ; resumes++) {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 32000,
      // If a safety filter declines the request, the API retries it on another
      // model inside the same call, so a false positive does not cost a day.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      // Each search makes the server re-read everything so far. Caching bills
      // those re-reads at a tenth of the price, which is most of the cost.
      cache_control: { type: "ephemeral" },
      thinking: { type: "adaptive" },
      output_config: { effort: "high" },
      system,
      tools: [
        {
          type: "web_search_20260318",
          name: "web_search",
          max_uses: maxSearches,
          user_location: {
            type: "approximate",
            city: "Pottstown",
            region: "Pennsylvania",
            country: "US",
            timezone: "America/New_York"
          }
        }
      ],
      messages: conversation,
      ...(container ? { container } : {})
    });
    const message = await stream.finalMessage();

    usage.input_tokens += message.usage.input_tokens + (message.usage.cache_creation_input_tokens ?? 0);
    usage.cached_tokens += message.usage.cache_read_input_tokens ?? 0;
    usage.output_tokens += message.usage.output_tokens;
    usage.searches += message.usage.server_tool_use?.web_search_requests ?? 0;
    if (message.container?.id) {
      container = message.container.id;
    }
    reply.push(...message.content);
    for (const block of message.content) {
      // A failed search carries an error object here, not a list.
      if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
        for (const result of block.content) {
          if (result.url) {
            searchedUrls.add(result.url);
          }
        }
      }
    }

    if (message.stop_reason === "pause_turn") {
      if (resumes >= MAX_RESUMES) {
        throw new Error(`Claude was still searching after ${MAX_RESUMES} resumes; giving up.`);
      }
      // Sending the paused reply back unchanged makes the server carry on.
      conversation.push({ role: "assistant", content: message.content });
      continue;
    }
    if (message.stop_reason === "refusal") {
      throw new Error(`Claude declined the request (${message.stop_details?.category ?? "no category"}).`);
    }
    if (message.stop_reason === "max_tokens") {
      throw new Error("Claude's reply was cut off at the length limit.");
    }
    break;
  }

  const text = reply
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("");
  return { text, searchedUrls, content: reply, usage };
}

/** Turns an API failure into one line a person can act on, then rethrows the rest. */
export function explainApiError(error) {
  if (error instanceof Anthropic.AuthenticationError) {
    return "The Claude API rejected the credentials. Set ANTHROPIC_API_KEY (in .env.local, or as a GitHub Actions secret).";
  }
  if (error instanceof Anthropic.RateLimitError) {
    return "The Claude API rate limit was hit. Run it again in a few minutes.";
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return `Could not reach the Claude API: ${error.message}`;
  }
  if (error instanceof Anthropic.APIError) {
    return `Claude API error ${error.status}: ${error.message}`;
  }
  return error?.message || String(error);
}

/** The text between <tag> and </tag>, or null. */
export function extractTag(text, tag) {
  const match = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(text);
  return match ? match[1].trim() : null;
}
