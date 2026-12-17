// src/tests/core/state/session.selectors.spec.ts

import { ChatSession, GlobalConfig, ProviderConfig, SESSION_IDS, createSession } from '../../../app/core/models';
import { activeSessions, importTargets, modeSessions, sessionReadiness, validSessions } from '../../../app/core/state/session.selectors';

const config = (partial: Partial<GlobalConfig> = {}): GlobalConfig => ({
    includeHistory: true,
    streamMode: false,
    isCompareMode: false,
    includeReasoningExport: true,
    activeSessionId: 'session-a',
    splitWidth: 50,
    ...partial
});

const providers: ProviderConfig[] = [
    { id: 'openai', name: 'OpenAI', apiUrl: 'https://api.openai.com/v1', apiToken: 'sk-test' }
];

function session(id: string, partial: Partial<ChatSession> = {}): ChatSession {
    return { ...createSession(id, id), ...partial };
}

const { single, a, b } = SESSION_IDS;
const all = (partial: Record<string, Partial<ChatSession>> = {}) =>
    [session(single, partial[single]), session(a, partial[a]), session(b, partial[b])];

describe('session selectors', () => {
    it('Único usa su propia ventana, no la A', () => {
        expect(activeSessions(all(), config(), providers).map(s => s.id)).toEqual([single]);
    });

    it('Dividir muestra A y B, sin la de Único', () => {
        expect(modeSessions(all(), true).map(s => s.id)).toEqual([a, b]);
        expect(activeSessions(all(), config({ isCompareMode: true }), providers).map(s => s.id)).toEqual([a, b]);
    });

    it('compare con una sola válida manda sólo a esa (no fuerza A)', () => {
        const sessions = all({ [a]: { model: '' } });
        expect(activeSessions(sessions, config({ isCompareMode: true }), providers).map(s => s.id)).toEqual([b]);
    });

    it('compare sin válidas devuelve las dos para configurar', () => {
        const sessions = all({ [a]: { model: '' }, [b]: { model: '' } });
        expect(activeSessions(sessions, config({ isCompareMode: true }), providers).map(s => s.id)).toEqual([a, b]);
    });

    it('una importación de una sesión va a Único; de dos, a A y B', () => {
        expect(importTargets(all(), 1).map(s => s.id)).toEqual([single]);
        expect(importTargets(all(), 2).map(s => s.id)).toEqual([a, b]);
    });

    it('readiness explica qué falta', () => {
        expect(sessionReadiness(session('a', { model: '' }), providers).reason).toContain('modelo');
        expect(sessionReadiness(session('a'), []).reason).toContain('Proveedor');
        expect(sessionReadiness(session('a'), providers).ready).toBe(true);
    });

    it('validSessions filtra por configuración completa', () => {
        const sessions = [session('a'), session('b', { model: '' })];
        expect(validSessions(sessions, providers).map(s => s.id)).toEqual(['a']);
    });
});
