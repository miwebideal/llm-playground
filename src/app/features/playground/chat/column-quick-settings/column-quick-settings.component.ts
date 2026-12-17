// src/app/features/playground/chat/column-quick-settings/column-quick-settings.component.ts

import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { LucideSettings2 } from '@lucide/angular';
import { ChatSession } from '../../../../core/models';
import { ModelRegistryService } from '../../../../core/registry/model-registry.service';
import { LlmOrchestratorService } from '../../../../core/services/llm-orchestrator.service';
import { SessionConfigService } from '../../../../core/services/session-config.service';
import { InfoTipComponent } from '../../../../components/info-tip/info-tip.component';
import { HELP } from '../../../../constants/help.constants';
import { SettingsConnectionComponent } from '../../settings-connection/settings-connection.component';

/** Lo básico de una ventana, a mano desde su cabecera. Se aplica al instante. */
@Component({
    selector: 'app-column-quick-settings',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [SettingsConnectionComponent, InfoTipComponent, LucideSettings2],
    templateUrl: './column-quick-settings.component.html'
})
export class ColumnQuickSettingsComponent {

    session = input.required<ChatSession>();
    openFull = output<void>();

    private sessionConfig = inject(SessionConfigService);
    private registry = inject(ModelRegistryService);
    readonly orchestrator = inject(LlmOrchestratorService);

    readonly help = HELP;
    readonly revision = signal(0);
    readonly temperatureSupported = computed(() => this.session().model ? this.registry.capabilities(this.session()).temperature : true);

    async apply(partial: Partial<ChatSession>): Promise<void> {
        const applied = await this.sessionConfig.apply(this.session().id, partial);
        // Si se canceló el chat nuevo, los selects vuelven a mostrar lo que había.
        if (!applied) this.revision.update(value => value + 1);
    }

    onTemperature(event: Event): void {
        const value = (event.target as HTMLInputElement).valueAsNumber;
        if (Number.isFinite(value)) void this.apply({ temperature: value });
    }
}
