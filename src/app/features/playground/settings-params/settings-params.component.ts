// src/app/features/playground/settings-params/settings-params.component.ts

import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { LucideRotateCcw } from '@lucide/angular';
import { ChatSession, DEFAULT_SESSION_SETTINGS, ReasoningEffort } from '../../../core/models';
import { ModelRegistryService } from '../../../core/registry/model-registry.service';
import { ToggleComponent } from '../../../components/toggle/toggle.component';
import { InfoTipComponent } from '../../../components/info-tip/info-tip.component';
import { HELP } from '../../../constants/help.constants';

/** Edita los parámetros de una ventana. No guarda: emite cada cambio y decide quien lo usa. */
@Component({
    selector: 'app-settings-params',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ToggleComponent, InfoTipComponent, LucideRotateCcw],
    templateUrl: './settings-params.component.html'
})
export class SettingsParamsComponent {

    session = input.required<ChatSession>();
    changed = output<Partial<ChatSession>>();

    private registry = inject(ModelRegistryService);

    readonly help = HELP;
    readonly unsupported = 'Este modelo no lo admite: se omite al enviar.';

    readonly capabilities = computed(() => this.registry.capabilities(this.session()));
    readonly tokenLabel = computed(() => this.registry.tokenLimitLabel(this.capabilities().tokenLimit));

    update<K extends keyof ChatSession>(key: K, value: ChatSession[K]): void {
        this.changed.emit({ [key]: value } as Partial<ChatSession>);
    }

    onNumber(key: 'temperature' | 'topP' | 'maxTokens', event: Event): void {
        const value = (event.target as HTMLInputElement).valueAsNumber;
        if (Number.isFinite(value)) this.update(key, value);
    }

    onEffort(event: Event): void {
        this.update('reasoningEffort', (event.target as HTMLSelectElement).value as ReasoningEffort);
    }

    onSystemPrompt(event: Event): void {
        this.update('systemPrompt', (event.target as HTMLTextAreaElement).value);
    }

    reset(): void {
        this.changed.emit({ ...DEFAULT_SESSION_SETTINGS });
    }
}
