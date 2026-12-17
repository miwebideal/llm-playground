// src/app/core/models/session.model.ts

import { Message } from './message.model';

export interface ChatSession {
    id: string;
    name: string;
    providerId: string;
    model: string;
    messages: Message[];
    useParams: boolean;
    temperature: number;
    topP: number;
    maxTokens: number;
    jsonMode: boolean;
    systemPrompt: string;
    tokenLimitOverride?: 'max_tokens' | 'max_completion_tokens';
    /** Vacío = no se manda y decide el proveedor. */
    reasoningEffort?: ReasoningEffort;
}

export type ReasoningEffort = '' | 'low' | 'medium' | 'high';

export const DEFAULT_SESSION_SETTINGS = {
    useParams: true,
    temperature: 0.7,
    topP: 1,
    maxTokens: 8192,
    jsonMode: false,
    systemPrompt: 'You are a helpful assistant.',
    reasoningEffort: ''
} as const;

/** El más barato de OpenAI en el catálogo. */
export const DEFAULT_MODEL = 'gpt-6-luna';

/** Cada modo tiene sus ventanas: Único usa la suya y Dividir usa A y B. */
export const SESSION_IDS = { single: 'session-single', a: 'session-a', b: 'session-b' } as const;

export function createSession(id: string, name: string, providerId = 'openai', model: string = DEFAULT_MODEL): ChatSession {
    return {
        id,
        name,
        providerId,
        model,
        messages: [],
        ...DEFAULT_SESSION_SETTINGS
    };
}
