// src/app/components/info-tip/info-tip.component.ts

import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, input, signal, viewChild } from '@angular/core';
import { LucideInfo, LucideTriangleExclamationPoint } from '@lucide/angular';

const BUBBLE_WIDTH = 240;
const GAP = 6;
const EDGE = 8;

let nextId = 0;

/**
 * Burbuja de ayuda: se abre al pasar el mouse o enfocar con teclado, y con un toque en el celular.
 * Se posiciona fija respecto de la pantalla para que no la corte un panel con scroll.
 */
@Component({
    selector: 'app-info-tip',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [LucideInfo, LucideTriangleExclamationPoint],
    templateUrl: './info-tip.component.html',
    host: {
        class: 'inline-flex align-middle',
        '(mouseenter)': 'show()',
        '(mouseleave)': 'hide()',
        '(document:click)': 'onDocumentClick($event)',
        '(document:keydown.escape)': 'hide()',
        '(window:scroll)': 'hide()'
    }
})
export class InfoTipComponent {

    text = input.required<string>();
    /** Nombre de lo que explica, para lectores de pantalla. */
    label = input('Más información');
    tone = input<'info' | 'warning'>('info');

    private host = inject<ElementRef<HTMLElement>>(ElementRef);
    private bubble = viewChild<ElementRef<HTMLElement>>('bubble');

    readonly id = `info-tip-${nextId++}`;
    readonly open = signal(false);
    readonly position = signal({ top: 0, left: 0 });

    constructor() {
        // Capa superior (popover): un padre con transform, como el modal animado, ya no la corre de lugar.
        effect(() => {
            const el = this.bubble()?.nativeElement;
            if (el && !el.matches(':popover-open')) el.showPopover();
        });
    }

    show(): void {
        const rect = this.host.nativeElement.getBoundingClientRect();
        const left = Math.min(Math.max(EDGE, rect.left - EDGE), window.innerWidth - BUBBLE_WIDTH - EDGE);
        this.position.set({ top: rect.bottom + GAP, left });
        this.open.set(true);
    }

    hide(): void {
        this.open.set(false);
    }

    toggle(event: Event): void {
        // Vive dentro de <label>: el clic no tiene que prender el interruptor de al lado.
        event.preventDefault();
        event.stopPropagation();
        if (this.open()) this.hide();
        else this.show();
    }

    onDocumentClick(event: Event): void {
        if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.hide();
    }
}
