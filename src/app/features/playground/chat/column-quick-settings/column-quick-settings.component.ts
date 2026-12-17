// src/app/features/playground/chat/column-quick-settings/column-quick-settings.component.ts

import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { LucideSettings2 } from '@lucide/angular';
import { ChatSession } from '../../../../core/models';
import { LlmOrchestratorService } from '../../../../core/services/llm-orchestrator.service';
import { SessionConfigService } from '../../../../core/services/session-config.service';
import { SettingsConnectionComponent } from '../../settings-connection/settings-connection.component';

/** Proveedor y modelo de una ventana, a mano desde su cabecera. Se aplica al instante; el resto, en Configurar. */
@Component({
    selector: 'app-column-quick-settings',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [SettingsConnectionComponent, LucideSettings2],
    templateUrl: './column-quick-settings.component.html'
})
export class ColumnQuickSettingsComponent {

    session = input.required<ChatSession>();
    openFull = output<void>();

    private sessionConfig = inject(SessionConfigService);
    readonly orchestrator = inject(LlmOrchestratorService);

    readonly revision = signal(0);

    async apply(partial: Partial<ChatSession>): Promise<void> {
        const applied = await this.sessionConfig.apply(this.session().id, partial);
        // Si se canceló el chat nuevo, los selects vuelven a mostrar lo que había.
        if (!applied) this.revision.update(value => value + 1);
    }
}
