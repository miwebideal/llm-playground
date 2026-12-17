// src/app/core/stores/session.store.ts

import { Injectable, inject, signal } from '@angular/core';
import {
    ChatSession,
    DEFAULT_MODEL,
    DEFAULT_SESSION_SETTINGS,
    Message,
    MessageMetrics,
    FinishReason,
    SESSION_IDS,
    isAppError,
    legacyError
} from '../models';
import { StorageService, STORAGE_KEYS } from '../services/storage.service';

const DEFAULT_SESSIONS: ChatSession[] = [
    { id: SESSION_IDS.single, name: 'Único', providerId: 'openai', model: '', messages: [], ...DEFAULT_SESSION_SETTINGS },
    { id: SESSION_IDS.a, name: 'Modelo A', providerId: 'openai', model: DEFAULT_MODEL, messages: [], ...DEFAULT_SESSION_SETTINGS },
    { id: SESSION_IDS.b, name: 'Modelo B', providerId: 'openai', model: DEFAULT_MODEL, messages: [], ...DEFAULT_SESSION_SETTINGS }
];

/**
 * Garantiza las tres ventanas fijas. Lo guardado antes de separar los modos
 * eran dos sesiones por posición: pasan a ser A y B, y Único arranca vacío y sin modelo.
 */
export function normalizeSessions(saved: ChatSession[]): ChatSession[] {
    const byId = new Map(saved.map(session => [session.id, session]));
    const legacy = saved.filter(session => !Object.values<string>(SESSION_IDS).includes(session.id));
    const pick = (id: string, fallbackIndex: number) =>
        byId.get(id) ?? (legacy[fallbackIndex] ? { ...legacy[fallbackIndex], id } : undefined);

    return DEFAULT_SESSIONS.map((base, index) => {
        if (base.id === SESSION_IDS.single) return byId.get(base.id) ?? base;
        return pick(base.id, index - 1) ?? base;
    });
}

const IMAGE_DATA_URL = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

function isSessions(data: unknown): boolean {
    if (!Array.isArray(data) || data.length === 0) return false;
    return data.every(item => {
        const session = item as Partial<ChatSession>;
        return typeof session.id === 'string'
            && typeof session.providerId === 'string'
            && Array.isArray(session.messages);
    });
}

function hydrateMetrics(raw: unknown): MessageMetrics | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const value = raw as MessageMetrics;
    return {
        ttft: typeof value.ttft === 'number' ? value.ttft : undefined,
        totalTime: typeof value.totalTime === 'number' ? value.totalTime : undefined,
        tokensIn: typeof value.tokensIn === 'number' ? value.tokensIn : undefined,
        tokensOut: typeof value.tokensOut === 'number' ? value.tokensOut : undefined,
        tokensCached: typeof value.tokensCached === 'number' ? value.tokensCached : undefined,
        estimated: value.estimated === true
    };
}

export function hydrateMessage(raw: unknown): Message | null {
    if (!raw || typeof raw !== 'object') return null;
    const message = raw as Partial<Message> & { error?: unknown };
    if (message.role !== 'user' && message.role !== 'assistant') return null;
    if (typeof message.content !== 'string') return null;

    const error = isAppError(message.error)
        ? message.error
        : typeof message.error === 'string' && message.error
            ? legacyError(message.error)
            : undefined;

    if (message.role === 'assistant' && !message.content && !error) return null;

    const rawTimestamp = message.timestamp ? new Date(message.timestamp) : new Date();
    const timestamp = Number.isNaN(rawTimestamp.getTime()) ? new Date() : rawTimestamp;

    // Sólo data URLs: un archivo importado no puede hacer que el navegador pida URLs externas.
    const images = Array.isArray(message.images)
        ? message.images.filter(url => typeof url === 'string' && IMAGE_DATA_URL.test(url))
        : [];

    return {
        id: typeof message.id === 'string' ? message.id : crypto.randomUUID(),
        images: images.length ? images : undefined,
        imageCount: images.length || (typeof message.imageCount === 'number' ? message.imageCount : undefined),
        role: message.role,
        content: message.content,
        reasoning: typeof message.reasoning === 'string' ? message.reasoning : undefined,
        timestamp,
        model: typeof message.model === 'string' ? message.model : undefined,
        provider: typeof message.provider === 'string' ? message.provider : undefined,
        finishReason: typeof message.finishReason === 'string' ? message.finishReason as FinishReason : undefined,
        metrics: hydrateMetrics(message.metrics),
        isStreaming: false,
        error
    };
}

function hydrateSession(session: ChatSession): ChatSession {
    const messages = (Array.isArray(session.messages) ? session.messages : [])
        .map(hydrateMessage)
        .filter((message): message is Message => message !== null);

    return {
        ...DEFAULT_SESSION_SETTINGS,
        ...session,
        providerId: session.providerId || 'unknown',
        model: session.model || '',
        messages,
        tokenLimitOverride: session.tokenLimitOverride === 'max_completion_tokens' || session.tokenLimitOverride === 'max_tokens'
            ? session.tokenLimitOverride
            : undefined
    };
}

@Injectable({ providedIn: 'root' })
export class SessionStore {

    private storage = inject(StorageService);

    private readonly _sessions = signal<ChatSession[]>([]);
    readonly sessions = this._sessions.asReadonly();
    readonly isLoaded = signal(false);

    constructor() {
        const saved = this.storage.load<ChatSession[]>(STORAGE_KEYS.sessions, isSessions);
        this._sessions.set(normalizeSessions(saved ?? DEFAULT_SESSIONS).map(hydrateSession));
        this.isLoaded.set(true);
    }

    updateSession(id: string, partial: Partial<ChatSession>): void {
        this._sessions.update(sessions =>
            sessions.map(session => session.id === id ? { ...session, ...partial } : session)
        );
        this.persist();
    }

    addMessage(sessionId: string, message: Message): void {
        this._sessions.update(sessions =>
            sessions.map(session => session.id === sessionId
                ? { ...session, messages: [...session.messages, message] }
                : session)
        );
        this.persist();
    }

    updateMessage(sessionId: string, messageId: string, updater: (message: Message) => Message): void {
        this._sessions.update(sessions =>
            sessions.map(session => session.id === sessionId
                ? { ...session, messages: session.messages.map(m => m.id === messageId ? updater(m) : m) }
                : session)
        );
        this.persist();
    }

    deleteMessage(sessionId: string, messageId: string): void {
        this._sessions.update(sessions =>
            sessions.map(session => session.id === sessionId
                ? { ...session, messages: session.messages.filter(m => m.id !== messageId) }
                : session)
        );
        this.persist();
    }

    clearMessages(sessionIds?: string[]): void {
        const ids = sessionIds && sessionIds.length ? new Set(sessionIds) : null;
        this._sessions.update(sessions =>
            sessions.map(session => !ids || ids.has(session.id) ? { ...session, messages: [] } : session)
        );
        this.persist();
    }

    truncateMessagesFrom(sessionId: string, index: number): void {
        this._sessions.update(sessions =>
            sessions.map(session => session.id === sessionId
                ? { ...session, messages: session.messages.slice(0, index + 1) }
                : session)
        );
        this.persist();
    }

    private persist(): void {
        // Las imágenes llenarían la cuota de localStorage: se guarda sólo cuántas eran.
        this.storage.save(STORAGE_KEYS.sessions, this._sessions().map(session => ({
            ...session,
            messages: session.messages.map(message => message.images
                ? { ...message, images: undefined, imageCount: message.images.length }
                : message)
        })));
    }
}
