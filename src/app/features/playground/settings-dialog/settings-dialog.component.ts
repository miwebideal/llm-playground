// src/app/features/playground/settings-dialog/settings-dialog.component.ts

import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { LucideX } from '@lucide/angular';
import { ChatSession, SESSION_IDS } from '../../../core/models';
import { ModelRegistryService } from '../../../core/registry/model-registry.service';
import { LlmOrchestratorService } from '../../../core/services/llm-orchestrator.service';
import { ModalService } from '../../../core/services/modal.service';
import { SessionConfigService, pickParams } from '../../../core/services/session-config.service';
import { modeSessions } from '../../../core/state/session.selectors';
import { ConfigStore } from '../../../core/stores/config.store';
import { SessionStore } from '../../../core/stores/session.store';
import { UiStore } from '../../../core/stores/ui.store';
import { ToggleComponent } from '../../../components/toggle/toggle.component';
import { InfoTipComponent } from '../../../components/info-tip/info-tip.component';
import { HELP } from '../../../constants/help.constants';
import { SettingsConnectionComponent } from '../settings-connection/settings-connection.component';
import { SettingsParamsComponent } from '../settings-params/settings-params.component';

/** Lo que se compara para saber si una ventana cambió. */
const SETTING_KEYS = [
    'providerId', 'model', 'tokenLimitOverride', 'useParams', 'temperature', 'topP',
    'maxTokens', 'jsonMode', 'systemPrompt', 'reasoningEffort'
] as const satisfies readonly (keyof ChatSession)[];

/**
 * Configuración completa de las ventanas del modo actual.
 * Se edita un borrador: Guardar lo aplica (con aviso si un cambio de modelo borra la charla) y Cancelar lo descarta.
 */
@Component({
    selector: 'app-settings-dialog',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ToggleComponent, InfoTipComponent, SettingsConnectionComponent, SettingsParamsComponent, LucideX],
    templateUrl: './settings-dialog.component.html',
    host: { '(document:keydown.escape)': 'onEscape()' }
})
export class SettingsDialogComponent {

    private configStore = inject(ConfigStore);
    private sessionStore = inject(SessionStore);
    private registry = inject(ModelRegistryService);
    private sessionConfig = inject(SessionConfigService);
    private modal = inject(ModalService);
    readonly orchestrator = inject(LlmOrchestratorService);
    readonly ui = inject(UiStore);

    private closeButton = viewChild.required<ElementRef<HTMLButtonElement>>('closeButton');

    readonly help = HELP;
    readonly isCompare = this.configStore.state().isCompareMode;

    /** Copias editables de las ventanas visibles al abrir. */
    readonly drafts = signal<ChatSession[]>(modeSessions(this.sessionStore.sessions(), this.isCompare).map(s => ({ ...s })));
    readonly streamMode = signal(this.configStore.state().streamMode);
    readonly includeHistory = signal(this.configStore.state().includeHistory);
    readonly syncParams = signal(this.ui.state().syncParams);
    readonly saving = signal(false);

    readonly activeId = signal(this.initialActive());
    readonly active = computed(() => this.drafts().find(d => d.id === this.activeId()) ?? this.drafts()[0]);

    constructor() {
        // Al abrir, el foco entra al diálogo; al cerrar vuelve a donde estaba.
        const previous = document.activeElement as HTMLElement | null;
        afterNextRender(() => this.closeButton().nativeElement.focus());
        inject(DestroyRef).onDestroy(() => previous?.focus?.());
    }

    tabLabel(draft: ChatSession, index: number): string {
        const name = draft.model ? this.registry.resolve(draft).label : 'sin modelo';
        return `${index === 0 ? 'A' : 'B'} · ${name}`;
    }

    onChange(partial: Partial<ChatSession>): void {
        const id = this.active()?.id;
        if (!id) return;
        const mirrored = this.isCompare && this.syncParams() ? pickParams(partial) : {};
        this.drafts.update(drafts => drafts.map(draft => {
            if (draft.id === id) return { ...draft, ...partial };
            return Object.keys(mirrored).length ? { ...draft, ...mirrored } : draft;
        }));
    }

    async save(): Promise<void> {
        if (this.saving()) return;
        this.saving.set(true);
        try {
            for (const draft of this.drafts()) {
                const diff = this.diff(draft);
                if (Object.keys(diff).length && !(await this.sessionConfig.apply(draft.id, diff, { sync: false }))) return;
            }
            this.configStore.update('streamMode', this.streamMode());
            this.configStore.update('includeHistory', this.includeHistory());
            this.ui.set('syncParams', this.syncParams());
            this.configStore.update('activeSessionId', this.activeId());
            this.close();
        } finally {
            this.saving.set(false);
        }
    }

    close(): void {
        this.ui.set('settingsOpen', false);
    }

    onEscape(): void {
        // Si está abierta la confirmación de chat nuevo, Escape es para ella.
        if (!this.modal.isOpen()) this.close();
    }

    private diff(draft: ChatSession): Partial<ChatSession> {
        const current = this.sessionStore.sessions().find(s => s.id === draft.id);
        if (!current) return {};
        const changes: Partial<Record<keyof ChatSession, unknown>> = {};
        for (const key of SETTING_KEYS) {
            if (draft[key] !== current[key]) changes[key] = draft[key];
        }
        return changes as Partial<ChatSession>;
    }

    private initialActive(): string {
        const wanted = this.configStore.state().activeSessionId;
        const ids = this.drafts().map(d => d.id);
        return ids.includes(wanted) ? wanted : ids[0] ?? SESSION_IDS.single;
    }
}
