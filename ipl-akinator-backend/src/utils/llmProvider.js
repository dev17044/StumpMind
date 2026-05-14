/**
 * llmProvider.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Unified LLM interface supporting:
 *   - Google Gemini via AI Studio (FREE - best choice)
 *   - Groq (FREE - Llama 70B, ultra fast)
 *   - Anthropic Claude (paid, best reasoning)
 *
 * All providers use OpenAI-compatible API format where possible.
 * Switch providers by changing LLM_PROVIDER in .env
 */

'use strict';

require('dotenv').config();

const MAX_TOKENS = 800;

// ── Per-provider config ───────────────────────────────────────────────────────
// IMPORTANT: apiKey uses a JS getter so process.env is read at CALL TIME,
// not at require() time. This fixes the bug where apiKey = undefined because
// some code paths required this module before dotenv ran.
const PROVIDERS = {
  gemini: {
    baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai',
    model:   'gemini-2.0-flash',
    get apiKey() { return process.env.GEMINI_API_KEY; },
    label:   'Google Gemini 2.0 Flash (free)',
  },
  groq: {
    baseURL: 'https://api.groq.com/openai/v1',
    model:   'llama-3.3-70b-versatile',
    get apiKey() { return process.env.GROQ_API_KEY; },
    label:   'Groq Llama 3.3 70B (free)',
  },
  anthropic: {
    model:  'claude-sonnet-4-20250514',
    get apiKey() { return process.env.ANTHROPIC_API_KEY; },
    label:  'Anthropic Claude Sonnet (paid)',
  },
};

function getProvider() {
  return (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
}

// ── OpenAI-compatible fetch (Gemini + Groq) ───────────────────────────────────
async function callOpenAICompat(config, messages, systemPrompt) {
  const provider = getProvider();
  if (!config.apiKey) {
    throw new Error(`Missing API key for provider "${provider}". Check your .env file.`);
  }

  const body = {
    model:      config.model,
    max_tokens: MAX_TOKENS,
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages,
    ],
    temperature: 0.4,
  };

  console.log(`[LLM] Calling ${provider} (${config.model}) key=${config.apiKey.slice(0,8)}...`);
  const t0 = Date.now();

  const res = await fetch(`${config.baseURL}/chat/completions`, {
    method:  'POST',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(body),
  });

  const ms = Date.now() - t0;

  if (!res.ok) {
    const err = await res.text();
    console.error(`[LLM] ${provider} HTTP ${res.status} after ${ms}ms:`, err);
    throw new Error(`${provider} API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  const reply = data.choices?.[0]?.message?.content?.trim() || '';
  console.log(`[LLM] ${provider} replied in ${ms}ms: ${reply.slice(0, 120)}${reply.length > 120 ? '...' : ''}`);
  return reply;
}

// ── Anthropic native SDK ───────────────────────────────────────────────────────
async function callAnthropic(config, messages, systemPrompt) {
  if (!config.apiKey) {
    throw new Error('Missing ANTHROPIC_API_KEY in .env');
  }

  const Anthropic = require('@anthropic-ai/sdk');
  const client    = new Anthropic({ apiKey: config.apiKey });

  console.log(`[LLM] Calling anthropic (${config.model})`);
  const t0 = Date.now();

  const response = await client.messages.create({
    model:      config.model,
    max_tokens: MAX_TOKENS,
    system:     systemPrompt,
    messages:   messages,
  });

  const reply = response.content[0]?.text?.trim() || '';
  console.log(`[LLM] anthropic replied in ${Date.now() - t0}ms: ${reply.slice(0, 120)}`);
  return reply;
}

// ── Public interface ──────────────────────────────────────────────────────────
/**
 * Send messages to the configured LLM.
 * @param {Array<{role: string, content: string}>} messages
 * @param {string} systemPrompt
 * @returns {Promise<string>} LLM text response
 */
async function chat(messages, systemPrompt = '') {
  const provider = getProvider();
  const config   = PROVIDERS[provider];
  if (!config) {
    throw new Error(`Unknown LLM_PROVIDER "${provider}". Use: gemini, groq, anthropic`);
  }

  if (provider === 'anthropic') {
    return callAnthropic(config, messages, systemPrompt);
  }
  return callOpenAICompat(config, messages, systemPrompt);
}

function getProviderInfo() {
  const provider = getProvider();
  const config   = PROVIDERS[provider];
  return {
    provider,
    model:  config?.model,
    label:  config?.label,
    hasKey: !!config?.apiKey,
  };
}

module.exports = { chat, getProviderInfo };
