// src/app/directives/code-copy.directive.ts

import { DestroyRef, Directive, ElementRef, Renderer2, afterNextRender, effect, inject, input } from '@angular/core';
import { ClipboardService } from '../core/services/clipboard.service';

const COPY_ICON = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg><span>Copiar</span>';
const CHECK_ICON = '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg><span>¡Copiado!</span>';

/** Envuelve cada `<pre>` del markdown con un botón de copiar, una vez que terminó el streaming. */
@Directive({
    selector: '[appCodeCopy]'
})
export class CodeCopyDirective {

    readonly isStreaming = input<boolean | undefined>(false, { alias: 'appCodeCopy' });

    private el = inject<ElementRef<HTMLElement>>(ElementRef);
    private renderer = inject(Renderer2);
    private clipboard = inject(ClipboardService);
    private resetTimers = new Set<ReturnType<typeof setTimeout>>();

    constructor() {
        const destroyRef = inject(DestroyRef);

        afterNextRender(() => {
            const host = this.el.nativeElement;
            const unlisten = this.renderer.listen(host, 'click', (event: MouseEvent) => {
                const button = (event.target as HTMLElement).closest<HTMLElement>('.copy-btn');
                const pre = button?.closest('.code-wrapper')?.querySelector('pre');
                if (button && pre) void this.copy(pre.textContent || '', button);
            });

            const observer = new MutationObserver(() => {
                if (!this.isStreaming()) this.wrapCodeBlocks();
            });
            observer.observe(host, { childList: true, subtree: true });
            if (!this.isStreaming()) this.wrapCodeBlocks();

            destroyRef.onDestroy(() => {
                unlisten();
                observer.disconnect();
            });
        });

        effect(() => {
            if (!this.isStreaming()) this.wrapCodeBlocks();
        });

        destroyRef.onDestroy(() => {
            this.resetTimers.forEach(timer => clearTimeout(timer));
            this.resetTimers.clear();
        });
    }

    private wrapCodeBlocks(): void {
        const blocks = this.el.nativeElement.querySelectorAll<HTMLElement>('pre:not(.wrapped)');

        blocks.forEach(pre => {
            this.renderer.addClass(pre, 'wrapped');

            const wrapper = this.renderer.createElement('div') as HTMLElement;
            this.renderer.addClass(wrapper, 'code-wrapper');
            const parent = pre.parentNode;
            if (parent) {
                this.renderer.insertBefore(parent, wrapper, pre);
                this.renderer.appendChild(wrapper, pre);
            }

            const button = this.renderer.createElement('button') as HTMLButtonElement;
            this.renderer.addClass(button, 'copy-btn');
            this.renderer.setAttribute(button, 'type', 'button');
            this.renderer.setAttribute(button, 'aria-label', 'Copiar código');
            this.renderer.setProperty(button, 'innerHTML', COPY_ICON);
            this.renderer.appendChild(wrapper, button);
        });
    }

    private async copy(code: string, button: HTMLElement): Promise<void> {
        const ok = await this.clipboard.copy(code, 'Código copiado al portapapeles');
        if (!ok) return;

        this.renderer.setProperty(button, 'innerHTML', CHECK_ICON);
        this.renderer.setAttribute(button, 'disabled', 'true');

        const timer = setTimeout(() => {
            this.resetTimers.delete(timer);
            this.renderer.setProperty(button, 'innerHTML', COPY_ICON);
            this.renderer.removeAttribute(button, 'disabled');
        }, 2000);
        this.resetTimers.add(timer);
    }
}
