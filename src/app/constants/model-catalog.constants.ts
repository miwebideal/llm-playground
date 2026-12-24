// src/app/constants/model-catalog.constants.ts

import { ModelCapabilities, ModelDefinition, ModelPricing } from '../core/models';

const BASE: ModelCapabilities = {
    systemPrompt: true,
    temperature: true,
    topP: true,
    jsonMode: true,
    vision: false,
    reasoning: false,
    streaming: true,
    usage: true,
    tokenLimit: 'max_tokens'
};

function caps(overrides: Partial<ModelCapabilities> = {}): ModelCapabilities {
    return { ...BASE, ...overrides };
}

const FULL = caps();
const REASONING = caps({ reasoning: true });
const COMPLETION = caps({
    tokenLimit: 'max_completion_tokens',
    temperature: false,
    topP: false,
    jsonMode: false,
    reasoning: true
});
/** Razonadores que usan `max_tokens` pero no aceptan `temperature` ni `top_p` (vía OpenRouter). */
const NO_SAMPLING = caps({ temperature: false, topP: false, reasoning: true });
/** Razonadores que aceptan `top_p` pero no `temperature`. */
const NO_TEMPERATURE = caps({ temperature: false, reasoning: true });

/** Última revisión de precios y modelos contra los proveedores. */
export const VERIFIED_AT = '2026-12-24';

/** Días que un modelo recién sumado lleva la etiqueta "nuevo". */
export const NEW_MODEL_DAYS = 30;

const NEW_DEC_16 = '2026-12-16';
const NEW_DEC_24 = '2026-12-24';

/** `cachedInput`: precio de los tokens de entrada que el proveedor sirve desde caché. */
function price(input: number, output: number, cachedInput?: number): ModelPricing {
    return { input, output, cachedInput, unit: 'per_1M', verifiedAt: VERIFIED_AT };
}

interface CatalogOptions {
    /** [entrada, salida, entrada cacheada] en USD por millón de tokens. */
    pricing?: [number, number, number?];
    /** Acepta imágenes adjuntas. */
    vision?: boolean;
    contextWindow?: number;
    maxOutput?: number;
    legacy?: boolean;
    /** Fecha en que se sumó al catálogo (YYYY-MM-DD). */
    added?: string;
}

function model(
    providerId: string,
    id: string,
    label: string,
    capabilities: ModelCapabilities,
    options: CatalogOptions = {}
): ModelDefinition {
    return {
        id,
        label,
        providerId,
        capabilities: options.vision ? { ...capabilities, vision: true } : capabilities,
        contextWindow: options.contextWindow,
        maxOutput: options.maxOutput,
        legacy: options.legacy,
        addedAt: options.added,
        pricing: options.pricing ? price(...options.pricing) : undefined
    };
}

export interface RetiredModel {
    providerId: string;
    id: string;
    replacement: string;
    note?: string;
}

const FW = 'accounts/fireworks/models/';

/** Modelos que se sacaron del catálogo: un chat que los tenga elegidos tiene que avisar. */
export const RETIRED_MODELS: RetiredModel[] = [
    { providerId: 'openai', id: 'gpt-5-nano', replacement: 'gpt-6-luna', note: 'OpenAI lo apaga el 2026-12-11.' },
    { providerId: 'openai', id: 'gpt-4.1-nano', replacement: 'gpt-6-luna' },
    { providerId: 'deepinfra', id: 'Qwen/Qwen3.8-2.4T-A95B', replacement: 'zai-org/GLM-5.3' },
    { providerId: 'deepinfra', id: 'tencent/Hy4-preview', replacement: 'tencent/Hy4' },
    { providerId: 'deepinfra', id: 'XiaomiMiMo/MiMo-V2.5-Pro', replacement: 'XiaomiMiMo/MiMo-V2.6-Pro' },
    { providerId: 'fireworks', id: FW + 'glm-5p1', replacement: FW + 'glm-5p3' },
    { providerId: 'fireworks', id: FW + 'nemotron-lightning-3p5-30b-a3b', replacement: FW + 'hy4-flash', note: 'Se sacó del catálogo: Hy4 Flash rinde más por el mismo precio.' },
    { providerId: 'fireworks', id: FW + 'gpt-oss-120b', replacement: FW + 'glm-5p3-flash', note: 'Se sacó del catálogo: GLM 5.3 Flash lo reemplaza.' },
    { providerId: 'fireworks', id: FW + 'qwen3p7-plus', replacement: FW + 'qwen4-max' },
    { providerId: 'together', id: 'openai/gpt-oss-120b', replacement: 'zai-org/GLM-5.3-Flash', note: 'Together lo retira el 2026-12-09.' },
    { providerId: 'together', id: 'Qwen/Qwen4-Max', replacement: 'zai-org/GLM-5.3', note: 'Together lo retira el 2027-01-04.' }
];

export const MODEL_CATALOG: ModelDefinition[] = [
    // OPENAI (precios de contexto corto: más de 272K tokens de entrada cuesta más)
    model('openai', 'gpt-6.3-astra', 'GPT-6.3 Astra', COMPLETION, { pricing: [8, 40, 0.4], contextWindow: 1_050_000, maxOutput: 128_000, vision: true, added: NEW_DEC_16 }),
    model('openai', 'gpt-6.2-astra', 'GPT-6.2 Astra', COMPLETION, { pricing: [8, 40, 0.4], contextWindow: 1_050_000, maxOutput: 128_000, vision: true }),
    model('openai', 'gpt-6.2-sol', 'GPT-6.2 Sol', COMPLETION, { pricing: [2, 10, 0.1], contextWindow: 1_050_000, maxOutput: 128_000, vision: true }),
    model('openai', 'gpt-6.1-terra', 'GPT-6.1 Terra', COMPLETION, { pricing: [1, 5, 0.05], contextWindow: 1_050_000, maxOutput: 128_000, vision: true }),
    model('openai', 'gpt-6-luna', 'GPT-6 Luna', COMPLETION, { pricing: [0.1, 0.5, 0.01], contextWindow: 1_050_000, maxOutput: 128_000, vision: true }),
    model('openai', 'gpt-6-astra', 'GPT-6 Astra', COMPLETION, { pricing: [10, 50, 1], contextWindow: 1_050_000, maxOutput: 128_000, vision: true }),
    model('openai', 'gpt-5.6-sol', 'GPT-5.6 Sol', COMPLETION, { pricing: [5, 30, 0.5], vision: true }),
    model('openai', 'gpt-5.6-terra', 'GPT-5.6 Terra', COMPLETION, { pricing: [2, 12, 0.2], vision: true }),
    model('openai', 'gpt-5.6-luna', 'GPT-5.6 Luna', COMPLETION, { pricing: [0.2, 1.2, 0.02], vision: true }),
    model('openai', 'gpt-5.4-mini', 'GPT-5.4 Mini', COMPLETION, { pricing: [0.75, 4.5, 0.075], vision: true }),
    // Se apaga el 2027-04-01.
    model('openai', 'gpt-5.4-nano', 'GPT-5.4 Nano', COMPLETION, { pricing: [0.2, 1.25, 0.02], legacy: true, vision: true }),
    // Los tres se apagan el 2027-01-14; el reemplazo oficial es gpt-6-luna.
    model('openai', 'gpt-4.1-mini', 'GPT-4.1 Mini', FULL, { pricing: [0.4, 1.6, 0.1], legacy: true, vision: true }),
    model('openai', 'gpt-4o', 'GPT-4o', FULL, { pricing: [2.5, 10, 1.25], legacy: true, vision: true }),
    model('openai', 'gpt-4o-mini', 'GPT-4o Mini', FULL, { pricing: [0.15, 0.6, 0.075], legacy: true, vision: true }),

    // DEEPINFRA
    model('deepinfra', 'deepseek-ai/DeepSeek-V4.1-Flash-1214', 'DeepSeek V4.1 Flash 1214', REASONING, { pricing: [0.098, 0.294, 0.0029], contextWindow: 1_048_576, vision: true, added: NEW_DEC_16 }),
    model('deepinfra', 'deepseek-ai/DeepSeek-V4.1-Flash-1017', 'DeepSeek V4.1 Flash 1017', REASONING, { pricing: [0.098, 0.294, 0.0029], contextWindow: 1_048_576, vision: true }),
    model('deepinfra', 'deepseek-ai/DeepSeek-V4.1-Flash', 'DeepSeek V4.1 Flash', REASONING, { pricing: [0.14, 0.42, 0.0042], contextWindow: 1_048_576, vision: true }),
    model('deepinfra', 'deepseek-ai/DeepSeek-V4-Pro', 'DeepSeek V4 Pro', REASONING, { pricing: [1.3, 2.6, 0.1], contextWindow: 1_048_576 }),
    model('deepinfra', 'zai-org/GLM-5.3', 'GLM 5.3', REASONING, { pricing: [0.5625, 2.5, 0.125], contextWindow: 1_048_576 }),
    model('deepinfra', 'zai-org/GLM-5.3-Flash', 'GLM 5.3 Flash', REASONING, { pricing: [0.15, 0.5, 0.03], contextWindow: 1_048_576, vision: true }),
    model('deepinfra', 'Qwen/Qwen4-Max', 'Qwen 4 Max', REASONING, { pricing: [1.413, 4.24, 0.071], contextWindow: 1_000_000, vision: true }),
    model('deepinfra', 'Qwen/Qwen4-35B-A3B', 'Qwen 4 (35B)', REASONING, { pricing: [0.06, 0.36, 0.003], contextWindow: 1_048_576, vision: true, added: NEW_DEC_16 }),
    model('deepinfra', 'Qwen/Qwen3.8-27B', 'Qwen 3.8 (27B)', REASONING, { pricing: [0.15, 1.875, 0.0375], contextWindow: 262_144, vision: true }),
    model('deepinfra', 'moonshotai/Kimi-K3.1-Pro', 'Kimi K3.1 Pro', REASONING, { pricing: [2, 10, 0.2], contextWindow: 1_048_576, vision: true }),
    model('deepinfra', 'moonshotai/Kimi-K3', 'Kimi K3', REASONING, { pricing: [2.85, 14.25, 0.285], contextWindow: 1_048_576, vision: true }),
    model('deepinfra', 'tencent/Hy4', 'Tencent Hy4', REASONING, { pricing: [0.834, 2.501, 0.042], contextWindow: 1_048_576, vision: true }),
    model('deepinfra', 'XiaomiMiMo/MiMo-V2.6-Pro', 'MiMo V2.6 Pro', REASONING, { pricing: [0.387, 0.783, 0.0032], contextWindow: 1_048_576, vision: true }),
    model('deepinfra', 'openai/gpt-oss-120b', 'GPT-OSS (120B)', REASONING, { pricing: [0.037, 0.17, 0.0185], contextWindow: 131_072 }),
    model('deepinfra', 'nvidia/NVIDIA-Nemotron-3-Ultra-550B-A55B', 'Nemotron 3 Ultra (550B)', REASONING, { pricing: [0.5, 2.2, 0.1], contextWindow: 262_144 }),
    model('deepinfra', 'Qwen/Qwen3.6-35B-A3B', 'Qwen 3.6 (35B)', REASONING, { pricing: [0.1, 0.95, 0.1], contextWindow: 262_144, vision: true }),
    model('deepinfra', 'Qwen/Qwen3.5-397B-A17B', 'Qwen 3.5 (397B)', REASONING, { pricing: [0.45, 3, 0.22], contextWindow: 262_144, vision: true }),
    model('deepinfra', 'deepseek-ai/DeepSeek-V3.2', 'DeepSeek V3.2', FULL, { pricing: [0.26, 0.38, 0.13], contextWindow: 163_840 }),
    model('deepinfra', 'meta-models/Muse-Glimmer-1.5-30B', 'Muse Glimmer 1.5 (30B)', REASONING, { pricing: [0.3, 1.2, 0.04], contextWindow: 1_048_576, vision: true, added: NEW_DEC_24 }),
    model('deepinfra', 'google/gemma-4-31B-it', 'Gemma 4 (31B)', FULL, { pricing: [0.2, 0.4], contextWindow: 262_144, vision: true }),
    model('deepinfra', 'google/gemma-4-26B-A4B-it', 'Gemma 4 (26B)', FULL, { pricing: [0.07, 0.34], contextWindow: 262_144, vision: true }),

    // GROQ (qwen3.8-27b está en preview)
    model('groq', 'qwen/qwen3.8-27b', 'Qwen 3.8 (27B)', REASONING, { pricing: [0.8, 4], contextWindow: 131_072, maxOutput: 16_384, vision: true }),
    model('groq', 'openai/gpt-oss-120b', 'GPT-OSS (120B)', REASONING, { pricing: [0.33, 0.71, 0.165], contextWindow: 131_072, maxOutput: 65_536 }),
    model('groq', 'openai/gpt-oss-20b', 'GPT-OSS (20B)', REASONING, { pricing: [0.17, 0.36, 0.085], contextWindow: 131_072, maxOutput: 65_536 }),

    // FIREWORKS AI (precios del modo serverless Standard)
    model('fireworks', 'accounts/fireworks/models/deepseek-v4p1-flash-1214', 'DeepSeek V4.1 Flash 1214', REASONING, { pricing: [0.15, 0.6, 0.003], contextWindow: 1_048_576, vision: true, added: NEW_DEC_16 }),
    model('fireworks', 'accounts/fireworks/models/deepseek-v4p1-flash-1017', 'DeepSeek V4.1 Flash 1017', REASONING, { pricing: [0.3, 1.2, 0.006], contextWindow: 1_048_576, vision: true }),
    model('fireworks', 'accounts/fireworks/models/deepseek-v4p1-flash', 'DeepSeek V4.1 Flash', REASONING, { pricing: [0.3, 1.2, 0.006], contextWindow: 1_048_576, vision: true }),
    model('fireworks', 'accounts/fireworks/models/glm-5p3', 'GLM 5.3', REASONING, { pricing: [1.4, 4.4, 0.26], contextWindow: 1_048_576 }),
    model('fireworks', 'accounts/fireworks/models/glm-5p3-flash', 'GLM 5.3 Flash', REASONING, { pricing: [0.15, 0.5, 0.03], contextWindow: 1_048_576, vision: true }),
    model('fireworks', 'accounts/fireworks/models/qwen4-max', 'Qwen 4 Max', REASONING, { pricing: [1.5, 4.5, 0.075], contextWindow: 262_144, vision: true }),
    model('fireworks', 'accounts/fireworks/models/qwen3p8-max', 'Qwen 3.8 Max', REASONING, { pricing: [2, 6, 0.25], vision: true }),
    model('fireworks', 'accounts/fireworks/models/kimi-k3p1-pro', 'Kimi K3.1 Pro', REASONING, { pricing: [2, 10, 0.2], contextWindow: 1_048_576, vision: true }),
    model('fireworks', 'accounts/fireworks/models/kimi-k3', 'Kimi K3', REASONING, { pricing: [3, 15, 0.3], contextWindow: 1_048_576, vision: true }),
    model('fireworks', 'accounts/fireworks/models/muse-spark-open', 'Muse Spark Open', REASONING, { pricing: [1.25, 4.25, 0.15], contextWindow: 1_048_576, vision: true }),
    model('fireworks', 'accounts/fireworks/models/minimax-m4', 'MiniMax M4', REASONING, { pricing: [0.8, 3.1, 0.05], contextWindow: 1_048_576, vision: true, added: NEW_DEC_24 }),
    model('fireworks', 'accounts/fireworks/models/minimax-m3p1-flash', 'MiniMax M3.1 Flash', REASONING, { pricing: [0.15, 0.6, 0.015], contextWindow: 1_048_576, vision: true, added: NEW_DEC_16 }),
    model('fireworks', 'accounts/fireworks/models/minimax-m3', 'MiniMax M3', REASONING, { pricing: [0.3, 1.2, 0.06], contextWindow: 524_288 }),
    model('fireworks', 'accounts/fireworks/models/hy4-flash', 'Hy4 Flash', REASONING, { pricing: [0.07, 0.281, 0.003], contextWindow: 524_288, vision: true }),

    // GEMINI (endpoint compatible con OpenAI). Los IDs exactos se confirman con /models.
    model('gemini', 'gemini-4-carbon', 'Gemini 4 Carbon', REASONING, { pricing: [4, 20, 0.2], contextWindow: 1_048_576, vision: true }),
    model('gemini', 'gemini-4-neon', 'Gemini 4 Neon', REASONING, { pricing: [3, 15, 0.15], contextWindow: 1_048_576, vision: true }),
    model('gemini', 'gemini-helium', 'Gemini Helium', REASONING, { pricing: [1.5, 7.5, 0.075], contextWindow: 1_048_576, maxOutput: 65_536, vision: true, added: NEW_DEC_24 }),
    model('gemini', 'gemini-4-hydrogen', 'Gemini 4 Hydrogen', REASONING, { pricing: [1.5, 7.5, 0.075], contextWindow: 1_048_576, vision: true }),
    // Precio promocional hasta el 2026-12-31; desde 2027 pasa a 1.5 / 7.5.
    model('gemini', 'gemini-3.8-flash', 'Gemini 3.8 Flash', FULL, { pricing: [0.75, 3.75, 0.075], contextWindow: 1_048_576, vision: true }),
    model('gemini', 'gemini-3.5-flash-lite', 'Gemini 3.5 Flash-Lite', FULL, { pricing: [0.3, 2.5, 0.03], contextWindow: 1_048_576, vision: true }),
    // Se apaga el 2027-05-07.
    model('gemini', 'gemini-3.1-flash-lite', 'Gemini 3.1 Flash-Lite', FULL, { pricing: [0.25, 1.5, 0.025], legacy: true, vision: true }),

    // OPENROUTER
    model('openrouter', 'anthropic/claude-fable-5.2', 'Claude Fable 5.2', NO_SAMPLING, { pricing: [8, 40, 0.2], contextWindow: 1_000_000, vision: true }),
    model('openrouter', 'anthropic/claude-opus-5.6', 'Claude Opus 5.6', NO_SAMPLING, { pricing: [4, 20, 0.2], contextWindow: 1_000_000, maxOutput: 128_000, vision: true, added: NEW_DEC_24 }),
    model('openrouter', 'anthropic/claude-sonnet-5.6', 'Claude Sonnet 5.6', NO_SAMPLING, { pricing: [2, 10, 0.1], contextWindow: 1_000_000, maxOutput: 128_000, vision: true, added: NEW_DEC_24 }),
    model('openrouter', 'anthropic/claude-opus-5.5', 'Claude Opus 5.5', NO_SAMPLING, { pricing: [4, 20, 0.2], contextWindow: 1_000_000, vision: true }),
    model('openrouter', 'anthropic/claude-sonnet-5.5', 'Claude Sonnet 5.5', NO_SAMPLING, { pricing: [2, 10, 0.1], contextWindow: 1_000_000, vision: true }),
    model('openrouter', 'anthropic/claude-haiku-5.5', 'Claude Haiku 5.5', NO_SAMPLING, { pricing: [0.1, 0.5, 0.01], contextWindow: 1_000_000, vision: true }),
    model('openrouter', 'anthropic/claude-opus-5', 'Claude Opus 5', NO_SAMPLING, { pricing: [5, 25, 0.5], contextWindow: 1_000_000, legacy: true, vision: true }),
    model('openrouter', 'anthropic/claude-sonnet-5', 'Claude Sonnet 5', NO_SAMPLING, { pricing: [2, 10, 0.2], contextWindow: 1_000_000, legacy: true, vision: true }),
    model('openrouter', 'openai/gpt-6.3-astra', 'GPT-6.3 Astra', NO_SAMPLING, { pricing: [8, 40, 0.4], contextWindow: 1_050_000, vision: true, added: NEW_DEC_16 }),
    model('openrouter', 'openai/gpt-6.2-sol', 'GPT-6.2 Sol', NO_SAMPLING, { pricing: [2, 10, 0.1], contextWindow: 1_050_000, vision: true }),
    model('openrouter', 'google/gemini-4-carbon', 'Gemini 4 Carbon', REASONING, { pricing: [4, 20, 0.2], contextWindow: 1_048_576, vision: true }),
    model('openrouter', 'google/gemini-helium', 'Gemini Helium', REASONING, { pricing: [1.5, 7.5, 0.075], contextWindow: 1_048_576, maxOutput: 65_536, vision: true, added: NEW_DEC_24 }),
    model('openrouter', 'x-ai/grok-4.7', 'Grok 4.7', REASONING, { pricing: [2, 6, 0.5], contextWindow: 500_000, vision: true, added: NEW_DEC_16 }),
    model('openrouter', 'z-ai/glm-5.4', 'GLM 5.4', REASONING, { pricing: [1.4, 4.4, 0.26], contextWindow: 1_048_576, vision: true }),
    model('openrouter', 'minimax/minimax-m4', 'MiniMax M4', REASONING, { pricing: [0.8, 3.1, 0.05], contextWindow: 1_000_000, vision: true }),
    model('openrouter', 'meta/muse-glimmer-1.5', 'Muse Glimmer 1.5', REASONING, { pricing: [0.3, 1.2, 0.04], contextWindow: 1_048_576, maxOutput: 943_718, vision: true, added: NEW_DEC_24 }),
    model('openrouter', 'meta/muse-ember-1.1', 'Muse Ember 1.1', REASONING, { pricing: [0.07, 0.35, 0.002], contextWindow: 1_048_576, maxOutput: 943_718, vision: true, added: NEW_DEC_24 }),
    model('openrouter', 'meta/muse-ember', 'Muse Ember', REASONING, { pricing: [0.1, 0.5, 0.004], contextWindow: 1_048_576, maxOutput: 524_288, vision: true, added: NEW_DEC_16 }),
    model('openrouter', 'deepseek/deepseek-v4.1-flash-1214', 'DeepSeek V4.1 Flash 1214', REASONING, { pricing: [0.02, 0.1, 0.018], contextWindow: 1_048_576, vision: true, added: NEW_DEC_16 }),
    model('openrouter', 'deepseek/deepseek-v4.1-flash-1017', 'DeepSeek V4.1 Flash 1017', REASONING, { pricing: [0.098, 0.294, 0.0029], contextWindow: 1_048_576, vision: true }),
    model('openrouter', 'tencent/hy4.1-flash', 'Hy4.1 Flash', REASONING, { pricing: [0.035, 0.1405, 0.0015], contextWindow: 1_048_576, maxOutput: 65_536, vision: true, added: NEW_DEC_24 }),
    model('openrouter', 'mistralai/mistral-5-flash', 'Mistral 5 Flash', NO_TEMPERATURE, { pricing: [0.084, 0.24, 0.01], contextWindow: 1_048_576, maxOutput: 262_144, vision: true, added: NEW_DEC_24 }),
    model('openrouter', 'mistralai/mistral-5-nano', 'Mistral 5 Nano', NO_TEMPERATURE, { pricing: [0.042, 0.12, 0.005], contextWindow: 1_048_576, maxOutput: 262_144, vision: true, added: NEW_DEC_24 }),
    model('openrouter', 'qwen/qwen4-35b-a3b', 'Qwen 4 (35B)', REASONING, { pricing: [0.02, 0.15], contextWindow: 1_048_576, vision: true, added: NEW_DEC_16 }),
    model('openrouter', 'prime-intellect/intellect-4', 'INTELLECT-4', REASONING, { pricing: [0.1, 0.4, 0.01], contextWindow: 1_048_576, maxOutput: 131_072, added: NEW_DEC_24 }),
    model('openrouter', 'openai/gpt-oss-120b', 'GPT-OSS (120B)', REASONING, { pricing: [0.09, 0.36], contextWindow: 131_072 }),

    // TOGETHER AI
    model('together', 'deepseek-ai/DeepSeek-V4.1-Flash-1214', 'DeepSeek V4.1 Flash 1214', REASONING, { pricing: [0.24, 0.96, 0.0048], contextWindow: 1_000_000, added: NEW_DEC_16 }),
    model('together', 'deepseek-ai/DeepSeek-V4.1-Flash-1017', 'DeepSeek V4.1 Flash 1017', REASONING, { pricing: [0.3, 1.2, 0.006], contextWindow: 1_000_000 }),
    model('together', 'zai-org/GLM-5.3', 'GLM 5.3', REASONING, { pricing: [1.26, 3.96, 0.234], contextWindow: 1_048_575 }),
    model('together', 'zai-org/GLM-5.3-Flash', 'GLM 5.3 Flash', REASONING, { pricing: [0.15, 0.5, 0.03], contextWindow: 1_048_575 }),
    model('together', 'moonshotai/Kimi-K3.1-Pro', 'Kimi K3.1 Pro', REASONING, { pricing: [2, 10, 0.2], contextWindow: 1_048_576, vision: true }),
    model('together', 'moonshotai/Kimi-K3', 'Kimi K3', REASONING, { pricing: [3, 15, 0.3], contextWindow: 1_048_576, vision: true }),
    model('together', 'MiniMaxAI/MiniMax-M3.1-Flash', 'MiniMax M3.1 Flash', REASONING, { pricing: [0.15, 0.6, 0.015], contextWindow: 1_048_576, added: NEW_DEC_16 }),
    model('together', 'tencent/Hy4', 'Tencent Hy4', REASONING, { pricing: [0.834, 2.501, 0.042], contextWindow: 1_048_576, vision: true }),
];
