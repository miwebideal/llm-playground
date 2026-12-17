// src/tests/core/stores/session.store.spec.ts

import { TestBed } from '@angular/core/testing';
import { SessionStore } from '../../../app/core/stores/session.store';
import { StorageService, STORAGE_KEYS } from '../../../app/core/services/storage.service';
import { ToastService } from '../../../app/core/services/toast.service';

function createStore(): SessionStore {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [ToastService, StorageService, SessionStore] });
    return TestBed.inject(SessionStore);
}

describe('SessionStore', () => {
    afterEach(() => localStorage.clear());

    const byId = (store: SessionStore, id: string) => store.sessions().find(s => s.id === id)!;

    it('crea Único (sin modelo), A y B si no hay datos', () => {
        localStorage.clear();
        const store = createStore();
        expect(store.sessions().map(s => s.id)).toEqual(['session-single', 'session-a', 'session-b']);
        expect(byId(store, 'session-single').model).toBe('');
        expect(byId(store, 'session-a').model).toBe('gpt-6-luna');
    });

    it('migra lo guardado antes de separar modos: A y B se conservan y Único arranca vacío', () => {
        localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify([
            { id: 'session-a', name: 'A', providerId: 'openai', model: 'gpt-4o', messages: [{ id: 'm1', role: 'user', content: 'hola' }] },
            { id: 'session-b', name: 'B', providerId: 'deepinfra', model: 'x', messages: [] }
        ]));
        const store = createStore();
        expect(byId(store, 'session-a').messages.length).toBe(1);
        expect(byId(store, 'session-b').providerId).toBe('deepinfra');
        expect(byId(store, 'session-single').messages.length).toBe(0);
        expect(byId(store, 'session-single').model).toBe('');
    });

    it('ids viejos o desconocidos se asignan a A y B por posición', () => {
        localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify([
            { id: 'vieja-1', name: 'A', providerId: 'openai', model: 'gpt-4o', messages: [] },
            { id: 'vieja-2', name: 'B', providerId: 'groq', model: 'y', messages: [] }
        ]));
        const store = createStore();
        expect(byId(store, 'session-a').model).toBe('gpt-4o');
        expect(byId(store, 'session-b').providerId).toBe('groq');
    });

    it('migra error string a AppError', () => {
        localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify([{
            id: 'session-a',
            name: 'A',
            providerId: 'openai',
            model: 'gpt-4o',
            messages: [{ id: 'm1', role: 'assistant', content: 'x', error: 'falló', timestamp: new Date().toISOString() }]
        }]));

        const message = byId(createStore(), 'session-a').messages[0];
        expect(message.error?.type).toBe('unknown');
        expect(message.error?.message).toBe('falló');
    });

    it('descarta assistant vacío sin error y normaliza fechas', () => {
        localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify([{
            id: 'session-a',
            name: 'A',
            providerId: 'openai',
            model: 'gpt-4o',
            messages: [
                { id: 'm1', role: 'assistant', content: '', timestamp: 'no-es-fecha' },
                { id: 'm2', role: 'user', content: 'hola', timestamp: '2026-01-01T00:00:00.000Z' }
            ]
        }]));

        const session = byId(createStore(), 'session-a');
        expect(session.messages.length).toBe(1);
        expect(session.messages[0].timestamp instanceof Date).toBe(true);
        expect(session.messages[0].isStreaming).toBe(false);
    });

    it('clearMessages sólo borra los ids indicados', () => {
        const store = createStore();
        store.addMessage('session-a', { id: 'a1', role: 'user', content: 'a', timestamp: new Date() });
        store.addMessage('session-b', { id: 'b1', role: 'user', content: 'b', timestamp: new Date() });

        store.clearMessages(['session-a']);
        expect(store.sessions().find(s => s.id === 'session-a')?.messages.length).toBe(0);
        expect(store.sessions().find(s => s.id === 'session-b')?.messages.length).toBe(1);
    });

    it('truncateMessagesFrom conserva hasta el índice', () => {
        const store = createStore();
        store.addMessage('session-a', { id: '1', role: 'user', content: 'a', timestamp: new Date() });
        store.addMessage('session-a', { id: '2', role: 'assistant', content: 'b', timestamp: new Date() });
        store.addMessage('session-a', { id: '3', role: 'user', content: 'c', timestamp: new Date() });

        store.truncateMessagesFrom('session-a', 0);
        expect(byId(store, 'session-a').messages.map(m => m.id)).toEqual(['1']);
    });
});
