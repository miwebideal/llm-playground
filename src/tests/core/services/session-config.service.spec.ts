// src/tests/core/services/session-config.service.spec.ts

import { TestBed } from '@angular/core/testing';
import { SESSION_IDS } from '../../../app/core/models';
import { ModalService } from '../../../app/core/services/modal.service';
import { SessionConfigService } from '../../../app/core/services/session-config.service';
import { ConfigStore } from '../../../app/core/stores/config.store';
import { SessionStore } from '../../../app/core/stores/session.store';
import { UiStore } from '../../../app/core/stores/ui.store';

function setup(confirmAnswer: boolean) {
    localStorage.clear();
    TestBed.resetTestingModule();
    const confirm = vi.fn().mockResolvedValue(confirmAnswer);
    TestBed.configureTestingModule({ providers: [{ provide: ModalService, useValue: { confirm, isOpen: () => false } }] });
    const store = TestBed.inject(SessionStore);
    store.addMessage(SESSION_IDS.a, { id: 'u1', role: 'user', content: 'hola', timestamp: new Date() });
    return { service: TestBed.inject(SessionConfigService), store, confirm, config: TestBed.inject(ConfigStore), ui: TestBed.inject(UiStore) };
}

const find = (store: SessionStore, id: string) => store.sessions().find(s => s.id === id)!;

describe('SessionConfigService', () => {
    afterEach(() => localStorage.clear());

    it('cambiar de modelo con mensajes pide confirmación y empieza un chat nuevo', async () => {
        const { service, store, confirm } = setup(true);
        expect(await service.apply(SESSION_IDS.a, { model: 'gpt-6.2-sol' })).toBe(true);
        expect(confirm).toHaveBeenCalledOnce();
        expect(find(store, SESSION_IDS.a).model).toBe('gpt-6.2-sol');
        expect(find(store, SESSION_IDS.a).messages).toEqual([]);
    });

    it('si se cancela, no cambia nada', async () => {
        const { service, store } = setup(false);
        expect(await service.apply(SESSION_IDS.a, { model: 'gpt-6.2-sol' })).toBe(false);
        expect(find(store, SESSION_IDS.a).model).toBe('gpt-6-luna');
        expect(find(store, SESSION_IDS.a).messages.length).toBe(1);
    });

    it('un parámetro no borra la charla ni pregunta', async () => {
        const { service, store, confirm } = setup(true);
        await service.apply(SESSION_IDS.a, { temperature: 0.2 });
        expect(confirm).not.toHaveBeenCalled();
        expect(find(store, SESSION_IDS.a).messages.length).toBe(1);
    });

    it('en Dividir con sincronización, los parámetros van a A y B pero el modelo no', async () => {
        const { service, store, config, ui } = setup(true);
        config.update('isCompareMode', true);
        ui.set('syncParams', true);
        await service.apply(SESSION_IDS.b, { temperature: 1.3, model: 'gpt-6.2-sol' });
        expect(find(store, SESSION_IDS.a).temperature).toBe(1.3);
        expect(find(store, SESSION_IDS.a).model).toBe('gpt-6-luna');
        expect(find(store, SESSION_IDS.b).model).toBe('gpt-6.2-sol');
    });
});
