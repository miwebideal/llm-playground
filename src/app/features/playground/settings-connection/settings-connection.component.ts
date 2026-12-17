// src/app/features/playground/settings-connection/settings-connection.component.ts

import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideRefreshCw } from '@lucide/angular';
import { ChatSession, keySource } from '../../../core/models';
import { ModelRegistryService } from '../../../core/registry/model-registry.service';
import { ModelDiscoveryService } from '../../../core/services/model-discovery.service';
import { ToastService } from '../../../core/services/toast.service';
import { ProviderStore } from '../../../core/stores/provider.store';
import { InfoTipComponent } from '../../../components/info-tip/info-tip.component';
import { CUSTOM_PROVIDER_ID } from '../../../constants/providers.constants';
import { HELP, unsupportedHelp } from '../../../constants/help.constants';
import { formatContext } from '../../../utils/format.utils';

type TokenOverride = 'max_tokens' | 'max_completion_tokens' | '';

let nextId = 0;

/** Elige proveedor y modelo de una ventana. No guarda: emite cada cambio y decide quien lo usa. */
@Component({
    selector: 'app-settings-connection',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, RouterLink, InfoTipComponent, LucideRefreshCw],
    templateUrl: './settings-connection.component.html'
})
export class SettingsConnectionComponent {

    session = input.required<ChatSession>();
    /** Versión corta para el desplegable de la cabecera: sin ficha del modelo. */
    compact = input(false);
    /** Mientras responde no se cambia de modelo. */
    locked = input(false);
    /** Al subirlo se vuelven a pintar los selects: sirve para deshacer una elección cancelada. */
    revision = input(0);
    changed = output<Partial<ChatSession>>();

    private providerStore = inject(ProviderStore);
    private registry = inject(ModelRegistryService);
    private discovery = inject(ModelDiscoveryService);
    private toast = inject(ToastService);

    readonly uid = nextId++;
    readonly help = HELP;
    readonly customId = CUSTOM_PROVIDER_ID;

    readonly providers = this.providerStore.providers;
    readonly activeProvider = computed(() => this.providers().find(p => p.id === this.session().providerId));
    readonly keyState = computed(() => keySource(this.activeProvider()));
    readonly refreshing = computed(() => this.discovery.loading().has(this.session().providerId));
    readonly lastFetch = computed(() => this.registry.remote()[this.session().providerId]?.fetchedAt ?? null);

    readonly forceManualModel = signal(false);

    readonly availableModels = computed(() => this.registry.list(this.session().providerId));
    readonly definition = computed(() => this.session().model ? this.registry.resolve(this.session()) : undefined);
    readonly restrictedLabels = computed(() => {
        const def = this.definition();
        return def ? this.registry.restrictedParamLabels(def.capabilities) : [];
    });
    readonly restrictedHelp = computed(() => unsupportedHelp(this.restrictedLabels()));

    readonly contextLabel = computed(() => formatContext(this.definition()?.contextWindow));
    readonly maxOutputLabel = computed(() => formatContext(this.definition()?.maxOutput));
    readonly tokenOverride = computed<TokenOverride>(() => this.session().tokenLimitOverride ?? '');

    get modelSelectValue(): string {
        const session = this.session();
        if (this.forceManualModel()) return 'manual';
        if (!session.model) return '';
        return this.availableModels().some(model => model.id === session.model) ? session.model : 'manual';
    }

    set modelSelectValue(value: string) {
        if (value === 'manual') {
            this.forceManualModel.set(true);
            return;
        }
        this.forceManualModel.set(false);
        this.changed.emit({ model: value, tokenLimitOverride: undefined });
    }

    constructor() {
        effect(() => {
            this.session().id;
            this.forceManualModel.set(false);
        });
    }

    onProviderChange(providerId: string): void {
        this.forceManualModel.set(false);
        this.changed.emit({ providerId, model: this.registry.cheapest(providerId)?.id ?? '', tokenLimitOverride: undefined });
    }

    updateProviderUrl(value: string): void {
        this.providerStore.updateProvider(CUSTOM_PROVIDER_ID, { apiUrl: value });
    }

    updateModel(value: string): void {
        this.changed.emit({ model: value, tokenLimitOverride: undefined });
    }

    setTokenOverride(value: TokenOverride): void {
        this.changed.emit({ tokenLimitOverride: value === '' ? undefined : value });
    }

    async refreshModels(): Promise<void> {
        const provider = this.activeProvider();
        if (!provider) return;
        try {
            const count = await this.discovery.refresh(provider);
            this.toast.success(`${provider.name}: ${count} modelos disponibles`);
        } catch (error) {
            this.toast.error(error instanceof Error ? error.message : 'No se pudo consultar /models');
        }
    }
}
