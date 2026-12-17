// src/app/core/state/session.selectors.ts

import { ChatSession, GlobalConfig, ProviderConfig, SESSION_IDS } from '../models';

export interface SessionReadiness {
    ready: boolean;
    reason?: string;
}

export function sessionReadiness(session: ChatSession, providers: ProviderConfig[]): SessionReadiness {
    const provider = providers.find(p => p.id === session.providerId);
    if (!provider) return { ready: false, reason: 'Proveedor no encontrado' };
    if (!provider.apiUrl) return { ready: false, reason: 'Falta la API URL' };
    if (!provider.apiToken) return { ready: false, reason: 'Falta el API token' };
    if (!session.model) return { ready: false, reason: 'Falta elegir un modelo' };
    return { ready: true };
}

export function validSessions(sessions: ChatSession[], providers: ProviderConfig[]): ChatSession[] {
    return sessions.filter(s => sessionReadiness(s, providers).ready);
}

/** Las ventanas que se ven en el modo actual: [Único] o [A, B]. */
export function modeSessions(sessions: ChatSession[], isCompareMode: boolean): ChatSession[] {
    const ids: string[] = isCompareMode ? [SESSION_IDS.a, SESSION_IDS.b] : [SESSION_IDS.single];
    return ids
        .map(id => sessions.find(session => session.id === id))
        .filter((session): session is ChatSession => !!session);
}

/** Dónde cae una importación: una sesión va a Único; dos o más, a A y B. */
export function importTargets(sessions: ChatSession[], count: number): ChatSession[] {
    return modeSessions(sessions, count > 1);
}

/** Las ventanas del modo que pueden recibir un mensaje. En Dividir, si sólo una está lista, se manda a esa. */
export function activeSessions(
    sessions: ChatSession[],
    config: GlobalConfig,
    providers: ProviderConfig[]
): ChatSession[] {
    const visible = modeSessions(sessions, config.isCompareMode);
    if (!config.isCompareMode) return visible;

    const valid = validSessions(visible, providers);
    return valid.length ? valid : visible;
}
