// src/app/core/services/session-config.service.ts

import { Injectable, inject } from '@angular/core';
import { ChatSession, SESSION_IDS } from '../models';
import { ModelRegistryService } from '../registry/model-registry.service';
import { ConfigStore } from '../stores/config.store';
import { SessionStore } from '../stores/session.store';
import { UiStore } from '../stores/ui.store';
import { ModalService } from './modal.service';

export type SessionSettings = Omit<ChatSession, 'id' | 'name' | 'messages'>;

/** Campos que se copian a la otra columna cuando "Sincronizar parámetros" está prendido. */
export const PARAM_KEYS = ['useParams', 'temperature', 'topP', 'maxTokens', 'jsonMode', 'systemPrompt', 'reasoningEffort'] as const;

export function changesModel(session: ChatSession, partial: Partial<ChatSession>): boolean {
    return (partial.providerId !== undefined && partial.providerId !== session.providerId)
        || (partial.model !== undefined && partial.model !== session.model);
}

export function pickParams(partial: Partial<ChatSession>): Partial<ChatSession> {
    return Object.fromEntries(Object.entries(partial).filter(([key]) => (PARAM_KEYS as readonly string[]).includes(key)));
}

/**
 * Único punto para cambiar la configuración de una ventana.
 * Cambiar de modelo con mensajes pide confirmación y empieza un chat nuevo:
 * así el resumen nunca mezcla respuestas de otro modelo.
 */
@Injectable({ providedIn: 'root' })
export class SessionConfigService {

    private sessionStore = inject(SessionStore);
    private configStore = inject(ConfigStore);
    private ui = inject(UiStore);
    private registry = inject(ModelRegistryService);
    private modal = inject(ModalService);

    /** La otra columna del modo Dividir, si los parámetros están sincronizados. */
    syncedPartner(sessionId: string): string | null {
        if (!this.configStore.state().isCompareMode || !this.ui.state().syncParams) return null;
        if (sessionId === SESSION_IDS.a) return SESSION_IDS.b;
        if (sessionId === SESSION_IDS.b) return SESSION_IDS.a;
        return null;
    }

    /** Aplica un cambio. Devuelve false si la persona canceló el chat nuevo. */
    async apply(sessionId: string, partial: Partial<ChatSession>, options: { sync?: boolean } = {}): Promise<boolean> {
        const session = this.find(sessionId);
        if (!session) return false;

        let update = partial;
        if (changesModel(session, partial)) {
            if (session.messages.length && !(await this.confirmNewChat(session, partial))) return false;
            update = { ...partial, messages: [], tokenLimitOverride: partial.tokenLimitOverride };
        }
        this.sessionStore.updateSession(sessionId, update);

        const partner = options.sync === false ? null : this.syncedPartner(sessionId);
        const params = pickParams(partial);
        if (partner && Object.keys(params).length) this.sessionStore.updateSession(partner, params);
        return true;
    }

    private confirmNewChat(session: ChatSession, partial: Partial<ChatSession>): Promise<boolean> {
        const next = { ...session, ...partial };
        const label = next.model ? this.registry.resolve(next).label : 'otro modelo';
        return this.modal.confirm({
            title: '¿Empezar un chat nuevo?',
            message: `Cambiar a ${label} empieza un chat nuevo en esta ventana. Los mensajes actuales se borran.`,
            confirmText: 'Chat nuevo',
            cancelText: 'Cancelar'
        });
    }

    private find(id: string): ChatSession | undefined {
        return this.sessionStore.sessions().find(session => session.id === id);
    }
}
