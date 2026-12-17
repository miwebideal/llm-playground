// src/app/core/stores/ui.store.ts

import { Injectable, computed, inject, signal } from '@angular/core';
import { APP_VERSION } from '../../constants/releases.constants';
import { StorageService, STORAGE_KEYS } from '../services/storage.service';

export interface UiState {
    /** Rail lateral fijado abierto (si no, se expande al pasar el mouse). */
    railPinned: boolean;
    /** Modal de ajustes del playground abierto. */
    settingsOpen: boolean;
    /** En modo dividido, cambiar parámetros afecta a ambas columnas. */
    syncParams: boolean;
    /** Última versión cuyas novedades se abrieron. */
    seenVersion: string;
}

const DEFAULT_UI: UiState = { railPinned: false, settingsOpen: false, syncParams: true, seenVersion: '' };

@Injectable({ providedIn: 'root' })
export class UiStore {

    private storage = inject(StorageService);
    private readonly _state = signal<UiState>({
        ...DEFAULT_UI,
        ...(this.storage.load<Partial<UiState>>(STORAGE_KEYS.ui, data => !!data && typeof data === 'object') ?? {}),
        settingsOpen: false // siempre arranca cerrado: el chat es lo primero
    });
    readonly state = this._state.asReadonly();
    readonly hasUnseenRelease = computed(() => this._state().seenVersion !== APP_VERSION);

    markReleaseSeen(): void {
        if (this.hasUnseenRelease()) this.set('seenVersion', APP_VERSION);
    }

    set<K extends keyof UiState>(key: K, value: UiState[K]): void {
        this._state.update(current => ({ ...current, [key]: value }));
        this.storage.save(STORAGE_KEYS.ui, this._state(), 200);
    }

    toggle(key: 'railPinned' | 'settingsOpen' | 'syncParams'): void {
        this.set(key, !this._state()[key]);
    }
}
