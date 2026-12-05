// src/app/core/models/api.model.ts
// Tipos del formato OpenAI-compatible (todos los proveedores usan este endpoint).

export interface ApiMessage {
    role: 'system' | 'user' | 'assistant';
    content: string | ApiContentPart[];
}

export type ApiContentPart =
    | { type: 'text'; text: string }
    | { type: 'image_url'; image_url: { url: string } };

export interface ApiPayload {
    model: string;
    messages: ApiMessage[];
    temperature?: number;
    top_p?: number;
    max_tokens?: number;
    max_completion_tokens?: number;
    response_format?: { type: string };
    reasoning_effort?: string;
    /** Formato propio de OpenRouter. */
    reasoning?: { effort: string };
    stream: boolean;
    stream_options?: { include_usage: boolean };
}

export interface ApiUsage {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
    /** Cada proveedor informa la caché con un nombre distinto. */
    prompt_tokens_details?: { cached_tokens?: number } | null;
    prompt_cache_hit_tokens?: number;
    cached_tokens?: number;
}

export interface ApiChoice {
    message?: {
        content?: string;
        reasoning?: string;
    };
    delta?: {
        content?: string;
        reasoning?: string;
        reasoning_content?: string;
    };
    finish_reason?: string | null;
}

export interface ApiResponse {
    choices?: ApiChoice[];
    usage?: ApiUsage;
}

export interface StreamChunkRaw {
    choices?: ApiChoice[];
    usage?: ApiUsage;
    error?: {
        message?: string;
        type?: string;
        code?: string | number;
    };
}

export interface ApiErrorResponse {
    error?: {
        message?: string;
        type?: string;
        code?: string | number;
    };
}
