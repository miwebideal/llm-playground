// src/app/features/playground/playground.page.ts

import { ChangeDetectionStrategy, Component, HostListener, computed, inject, signal } from '@angular/core';
import { LucideColumns2, LucideCopy, LucideDownload, LucideFileBraces, LucideFileText, LucideSettings2, LucideSquare, LucideUpload } from '@lucide/angular';
import { ChatImportService } from '../../core/services/chat-import.service';
import { LlmOrchestratorService } from '../../core/services/llm-orchestrator.service';
import { ModalService } from '../../core/services/modal.service';
import { ToastService } from '../../core/services/toast.service';
import { ExportService } from '../../core/services/export.service';
import { ConfigStore } from '../../core/stores/config.store';
import { ProviderStore } from '../../core/stores/provider.store';
import { SessionStore } from '../../core/stores/session.store';
import { UiStore } from '../../core/stores/ui.store';
import { importTargets } from '../../core/state/session.selectors';
import { ChatInputComponent } from './chat/chat-input/chat-input.component';
import { ChatLayoutComponent } from './chat/chat-layout/chat-layout.component';
import { SettingsDialogComponent } from './settings-dialog/settings-dialog.component';
import { SessionBarComponent } from './session-bar/session-bar.component';

@Component({
    selector: 'app-playground-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ChatLayoutComponent, ChatInputComponent, SessionBarComponent, SettingsDialogComponent,LucideSquare, LucideColumns2, LucideSettings2,
        LucideDownload, LucideFileBraces, LucideFileText, LucideCopy, LucideUpload
    ],
    templateUrl: './playground.page.html',
    host: { class: 'flex-1 flex min-h-0' }
})
export class PlaygroundPage {

    private configStore = inject(ConfigStore);
    private exportService = inject(ExportService);
    private importService = inject(ChatImportService);
    private modal = inject(ModalService);
    private toast = inject(ToastService);
    readonly orchestrator = inject(LlmOrchestratorService);
    readonly sessionStore = inject(SessionStore);
    readonly providerStore = inject(ProviderStore);
    readonly ui = inject(UiStore);

    readonly split = computed(() => this.configStore.state().isCompareMode);
    readonly settingsOpen = computed(() => this.ui.state().settingsOpen);
    readonly exportOpen = signal(false);
    readonly includeReasoning = computed(() => this.configStore.state().includeReasoningExport);

    setSplit(value: boolean): void {
        this.configStore.update('isCompareMode', value);
    }

    toggleReasoning(): void {
        this.configStore.update('includeReasoningExport', !this.includeReasoning());
    }

    export(kind: 'json' | 'md' | 'copy'): void {
        const args = [this.sessionStore.sessions(), this.configStore.state(), this.providerStore.providers(), this.includeReasoning()] as const;
        if (kind === 'json') this.exportService.exportChat(...args);
        else if (kind === 'md') this.exportService.exportMarkdown(...args);
        else void this.exportService.copyChat(...args);
        this.exportOpen.set(false);
    }

    async import(event: Event): Promise<void> {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];
        input.value = '';
        if (!file) return;

        try {
            const sessions = await this.importService.read(file);
            const overwrites = importTargets(this.sessionStore.sessions(), sessions.length).some(s => s.messages.length);
            if (overwrites) {
                const confirmed = await this.modal.confirm({
                    title: 'Importar conversación',
                    message: 'Se van a reemplazar los chats actuales por los del archivo.',
                    confirmText: 'Reemplazar',
                    cancelText: 'Cancelar',
                    isDanger: true
                });
                if (!confirmed) return;
            }
            this.importService.apply(sessions);
            this.toast.success('Conversación importada');
        } catch (error) {
            this.toast.error(error instanceof Error ? error.message : 'No se pudo importar el archivo');
        }
    }

    @HostListener('document:keydown.escape')
    closeMenus(): void {
        this.exportOpen.set(false);
    }
}
