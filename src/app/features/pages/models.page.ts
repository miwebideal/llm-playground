// src/app/features/pages/models.page.ts

import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { LucideChevronLeft, LucideChevronRight, LucideRefreshCw, LucideSearch } from '@lucide/angular';
import { ModelDefinition, keySource } from '../../core/models';
import { ModelRegistryService } from '../../core/registry/model-registry.service';
import { ModelDiscoveryService } from '../../core/services/model-discovery.service';
import { ToastService } from '../../core/services/toast.service';
import { ProviderStore } from '../../core/stores/provider.store';
import { VERIFIED_AT } from '../../constants/model-catalog.constants';
import { PROVIDER_PRESETS, providerName } from '../../constants/providers.constants';
import { formatContext } from '../../utils/format.utils';

/** En una sola columna (celular) se pagina fijo y se deja el scroll. */
const SINGLE_COLUMN_PAGE_SIZE = 8;
const FALLBACK_CARD_HEIGHT = 150;

@Component({
    selector: 'app-models-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [LucideSearch, LucideRefreshCw, LucideChevronLeft, LucideChevronRight],
    templateUrl: './models.page.html',
    host: { class: 'page flex flex-col' }
})
export class ModelsPage {

    private registry = inject(ModelRegistryService);
    private discovery = inject(ModelDiscoveryService);
    private providers = inject(ProviderStore);
    private toast = inject(ToastService);
    private host = inject<ElementRef<HTMLElement>>(ElementRef);
    private cards = viewChild<ElementRef<HTMLElement>>('cards');

    readonly presets = PROVIDER_PRESETS;
    readonly verifiedAt = VERIFIED_AT.split('-').reverse().join('/');
    readonly query = signal('');
    readonly provider = signal('all');
    readonly showDeprecated = signal(false);
    readonly onlyNew = signal(false);
    readonly refreshing = signal(false);
    readonly pageSize = signal(SINGLE_COLUMN_PAGE_SIZE);

    providerName = providerName;
    ctx = formatContext;

    readonly models = computed(() => {
        const q = this.query().trim().toLowerCase();
        const provider = this.provider();
        return this.registry.catalog()
            .filter(m => provider === 'all' || m.providerId === provider)
            .filter(m => this.showDeprecated() || (m.status !== 'deprecated' && !m.legacy))
            .filter(m => !this.onlyNew() || this.isNew(m))
            .filter(m => !q || m.label.toLowerCase().includes(q) || m.id.toLowerCase().includes(q));
    });

    /** Vuelve a 1 cada vez que cambia un filtro. */
    readonly page = linkedSignal({
        source: () => [this.query(), this.provider(), this.showDeprecated(), this.onlyNew()],
        computation: () => 1
    });
    readonly pageCount = computed(() => Math.max(1, Math.ceil(this.models().length / this.pageSize())));
    readonly pageModels = computed(() => {
        const size = this.pageSize();
        const start = (Math.min(this.page(), this.pageCount()) - 1) * size;
        return this.models().slice(start, start + size);
    });

    readonly hiddenCount = computed(() =>
        this.registry.catalog().filter(m => m.status === 'deprecated' || m.legacy).length
    );
    readonly newCount = computed(() => this.registry.catalog().filter(m => this.isNew(m)).length);
    readonly verifiedProviders = computed(() => Object.keys(this.registry.remote()).length);

    constructor() {
        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            const grid = this.cards()?.nativeElement;
            if (!grid || typeof ResizeObserver === 'undefined') return;
            const observer = new ResizeObserver(() => this.fitPageSize(grid));
            observer.observe(grid);
            destroyRef.onDestroy(() => observer.disconnect());
        });
    }

    isNew(model: ModelDefinition): boolean {
        return this.registry.isNew(model);
    }

    goTo(page: number): void {
        this.page.set(Math.min(Math.max(1, page), this.pageCount()));
        this.host.nativeElement.scrollTo({ top: 0 });
    }

    async refreshAll(): Promise<void> {
        const ready = this.providers.providers().filter(p => keySource(p) !== 'none' && !p.isCustom);
        if (!ready.length) {
            this.toast.warning('Cargá al menos una key en Claves para verificar disponibilidad.');
            return;
        }
        this.refreshing.set(true);
        const results = await Promise.allSettled(ready.map(p => this.discovery.refresh(p)));
        this.refreshing.set(false);
        const ok = results.filter(r => r.status === 'fulfilled').length;
        this.toast.info(`Verificados ${ok} de ${ready.length} proveedores`);
    }

    // Cuántas filas de tarjetas entran en el alto libre: así la página no necesita scroll.
    private fitPageSize(grid: HTMLElement): void {
        const style = getComputedStyle(grid);
        const columns = style.gridTemplateColumns.split(' ').filter(Boolean).length || 1;
        if (columns === 1) {
            this.pageSize.set(SINGLE_COLUMN_PAGE_SIZE);
            return;
        }
        const cardHeight = Math.max(...Array.from(grid.querySelectorAll<HTMLElement>('article'), card => card.offsetHeight), 0) || FALLBACK_CARD_HEIGHT;
        const gap = parseFloat(style.rowGap) || 0;
        const rows = Math.max(1, Math.floor((grid.clientHeight + gap) / (cardHeight + gap)));
        this.pageSize.set(rows * columns);
    }
}
