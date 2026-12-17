// src/app/core/services/chat-import.service.ts

import { Injectable, inject } from '@angular/core';
import { ChatSession, DEFAULT_SESSION_SETTINGS, Message } from '../models';
import { ConfigStore } from '../stores/config.store';
import { ProviderStore } from '../stores/provider.store';
import { SessionStore, hydrateMessage } from '../stores/session.store';
import { importTargets } from '../state/session.selectors';

const MAX_FILE_BYTES = 20 * 1024 * 1024;

export type ImportedSession = Partial<ChatSession> & { messages: Message[] };

type Raw = Record<string, unknown>;

function isRecord(value: unknown): value is Raw {
    return !!value && typeof value === 'object';
}

function oneOf<T extends string>(value: unknown, options: readonly T[]): T | undefined {
    return options.includes(value as T) ? value as T : undefined;
}

/** Lee sólo campos conocidos y con el tipo correcto: el archivo puede venir de cualquiera. */
export function parseChatExport(text: string): ImportedSession[] {
    let data: unknown;
    try {
        data = JSON.parse(text);
    } catch {
        throw new Error('El archivo no es un JSON válido.');
    }

    const sessions = isRecord(data) ? data['sessions'] : null;
    if (!Array.isArray(sessions) || !sessions.length) {
        throw new Error('No parece una exportación de LLM Playground.');
    }

    return sessions.slice(0, 2).map(raw => {
        if (!isRecord(raw) || !Array.isArray(raw['messages'])) {
            throw new Error('La exportación tiene una sesión sin mensajes.');
        }
        const text = (key: string, fallback: string) => typeof raw[key] === 'string' ? raw[key] as string : fallback;
        const num = (key: string, fallback: number) => Number.isFinite(raw[key]) ? raw[key] as number : fallback;
        const flag = (key: string, fallback: boolean) => typeof raw[key] === 'boolean' ? raw[key] as boolean : fallback;
        const defaults = DEFAULT_SESSION_SETTINGS;

        return {
            providerId: text('providerId', ''),
            model: text('model', ''),
            useParams: flag('useParams', defaults.useParams),
            temperature: num('temperature', defaults.temperature),
            topP: num('topP', defaults.topP),
            maxTokens: num('maxTokens', defaults.maxTokens),
            jsonMode: flag('jsonMode', defaults.jsonMode),
            systemPrompt: text('systemPrompt', defaults.systemPrompt),
            reasoningEffort: oneOf(raw['reasoningEffort'], ['low', 'medium', 'high'] as const) ?? '',
            tokenLimitOverride: oneOf(raw['tokenLimitOverride'], ['max_tokens', 'max_completion_tokens'] as const),
            messages: raw['messages']
                .map(hydrateMessage)
                .filter((message): message is Message => message !== null)
        };
    });
}

@Injectable({ providedIn: 'root' })
export class ChatImportService {

    private sessionStore = inject(SessionStore);
    private providerStore = inject(ProviderStore);
    private configStore = inject(ConfigStore);

    async read(file: File): Promise<ImportedSession[]> {
        if (file.size > MAX_FILE_BYTES) throw new Error('El archivo supera los 20 MB.');
        return parseChatExport(await file.text());
    }

    /** Una sesión va a la ventana de Único; dos, a A y B. Ajusta el modo según cuántas vengan. */
    apply(imported: ImportedSession[]): void {
        const targets = importTargets(this.sessionStore.sessions(), imported.length);
        const known = new Set(this.providerStore.providers().map(p => p.id));

        imported.forEach(({ providerId, model, ...rest }, index) => {
            const target = targets[index];
            if (!target) return;
            const connection = providerId && known.has(providerId) ? { providerId, model: model ?? '' } : {};
            this.sessionStore.updateSession(target.id, { ...rest, ...connection });
        });

        this.configStore.update('isCompareMode', imported.length > 1);
    }
}
