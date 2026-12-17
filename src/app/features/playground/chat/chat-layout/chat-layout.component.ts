// src/app/features/playground/chat/chat-layout/chat-layout.component.ts

import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { ChatColumnComponent } from '../chat-column/chat-column.component';
import { ModelRegistryService } from '../../../../core/registry/model-registry.service';
import { ConfigStore } from '../../../../core/stores/config.store';
import { SessionStore } from '../../../../core/stores/session.store';
import { modeSessions } from '../../../../core/state/session.selectors';

const MIN_WIDTH = 25;
const MAX_WIDTH = 75;
const KEY_STEP = 2;

function clampWidth(value: number): number {
    return Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, value));
}

@Component({
    selector: 'app-chat-layout',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ChatColumnComponent],
    templateUrl: './chat-layout.component.html',
    host: { class: 'flex flex-col min-h-0' }
})
export class ChatLayoutComponent {

    private sessionStore = inject(SessionStore);
    private configStore = inject(ConfigStore);
    private registry = inject(ModelRegistryService);
    private grid = viewChild<ElementRef<HTMLDivElement>>('grid');

    readonly activeMobileTab = signal(0);
    readonly dragging = signal(false);
    /** Ancho mientras se arrastra; se guarda en la config recién al soltar. */
    private readonly dragWidth = signal<number | null>(null);

    /** En modo dividido se muestran siempre las dos columnas (aunque una falte configurar). */
    readonly columns = computed(() => modeSessions(this.sessionStore.sessions(), this.configStore.state().isCompareMode));

    readonly split = computed(() => this.columns().length > 1);
    readonly leftWidth = computed(() => clampWidth(this.dragWidth() ?? this.configStore.state().splitWidth));
    readonly gridTemplate = computed(() => this.split()
        ? `minmax(0, ${this.leftWidth()}fr) auto minmax(0, ${100 - this.leftWidth()}fr)`
        : 'minmax(0, 1fr)');

    constructor() {
        effect(() => {
            const count = this.columns().length;
            if (this.activeMobileTab() >= count) this.activeMobileTab.set(0);
        });
    }

    label(index: number): string {
        const session = this.columns()[index];
        return session?.model ? this.registry.resolve(session).label : `Modelo ${index === 0 ? 'A' : 'B'}`;
    }

    onDragStart(event: PointerEvent): void {
        event.preventDefault();
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
        this.dragging.set(true);
    }

    onDrag(event: PointerEvent): void {
        const grid = this.grid()?.nativeElement;
        if (!this.dragging() || !grid) return;
        const rect = grid.getBoundingClientRect();
        this.dragWidth.set(clampWidth(((event.clientX - rect.left) / rect.width) * 100));
    }

    onDragEnd(): void {
        if (!this.dragging()) return;
        this.dragging.set(false);
        const width = this.dragWidth();
        if (width !== null) this.configStore.update('splitWidth', Math.round(width));
        this.dragWidth.set(null);
    }

    resetWidth(): void {
        this.configStore.update('splitWidth', 50);
    }

    onHandleKeydown(event: KeyboardEvent): void {
        if (event.key === 'Home') {
            event.preventDefault();
            this.resetWidth();
            return;
        }
        const delta = event.key === 'ArrowLeft' ? -KEY_STEP : event.key === 'ArrowRight' ? KEY_STEP : undefined;
        if (delta === undefined) return;
        event.preventDefault();
        this.configStore.update('splitWidth', clampWidth(this.leftWidth() + delta));
    }
}
