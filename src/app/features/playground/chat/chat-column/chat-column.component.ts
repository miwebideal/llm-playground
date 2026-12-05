// src/app/features/playground/chat/chat-column/chat-column.component.ts

import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { ChatSession } from '../../../../core/models';
import { ChatMessageComponent } from '../../../../components/chat-message/chat-message.component';
import { LlmOrchestratorService } from '../../../../core/services/llm-orchestrator.service';
import { ModelRegistryService } from '../../../../core/registry/model-registry.service';
import { ConfigStore } from '../../../../core/stores/config.store';
import { ProviderStore } from '../../../../core/stores/provider.store';
import { SessionStore } from '../../../../core/stores/session.store';
import { UiStore } from '../../../../core/stores/ui.store';
import { sessionReadiness } from '../../../../core/state/session.selectors';
import { providerName } from '../../../../constants/providers.constants';
import { LucideMessageSquare, LucideArrowDown, LucideChevronDown } from '@lucide/angular';

const PIN_THRESHOLD_PX = 48;
const FOLLOW_WINDOW_MS = 600;

@Component({
    selector: 'app-chat-column',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ChatMessageComponent, LucideMessageSquare, LucideArrowDown, LucideChevronDown],
    templateUrl: './chat-column.component.html'
})
export class ChatColumnComponent {

    session = input.required<ChatSession>();
    /** Posición de la columna: define el color de identidad (A violeta, B coral). */
    index = input<number>(0);

    private messagesContainer = viewChild<ElementRef<HTMLDivElement>>('messagesContainer');
    private messagesContent = viewChild<ElementRef<HTMLDivElement>>('messagesContent');
    private orchestrator = inject(LlmOrchestratorService);
    private sessionStore = inject(SessionStore);
    private providerStore = inject(ProviderStore);
    private configStore = inject(ConfigStore);
    private registry = inject(ModelRegistryService);
    private ui = inject(UiStore);

    readonly color = computed(() => this.index() === 0 ? 'var(--model-a)' : 'var(--model-b)');
    readonly label = computed(() => this.session().model ? this.registry.resolve(this.session()).label : 'Elegí un modelo');
    readonly providerLabel = computed(() => providerName(this.session().providerId));
    readonly ready = computed(() => sessionReadiness(this.session(), this.providerStore.providers()));

    readonly retirement = computed(() => this.registry.retirement(this.session().providerId, this.session().model));

    useModel(modelId: string): void {
        this.sessionStore.updateSession(this.session().id, { model: modelId, tokenLimitOverride: undefined });
    }

    readonly pinnedToBottom = signal(true);
    private lastSessionId = '';
    private lastUserMessageId = '';
    private lastContentChange = 0;
    private lastScrollTop = 0;
    private lastScrollHeight = 0;

    constructor() {
        effect(onCleanup => {
            const element = this.messagesContainer()?.nativeElement;
            const content = this.messagesContent()?.nativeElement;
            if (!element || !content) return;

            // Sólo se suelta el seguimiento si la posición SUBE sin que el contenido se haya
            // achicado: eso lo hace una persona. Que el texto crezca no cuenta.
            const onScroll = () => {
                const { scrollTop, scrollHeight, clientHeight } = element;
                const movedUp = scrollTop < this.lastScrollTop - 1 && scrollHeight >= this.lastScrollHeight;
                if (movedUp) this.pinnedToBottom.set(false);
                else if (scrollHeight - scrollTop - clientHeight < PIN_THRESHOLD_PX) this.pinnedToBottom.set(true);
                this.remember(element);
            };
            element.addEventListener('scroll', onScroll, { passive: true });

            // El markdown se pinta después que los datos: hay que bajar cuando cambia el alto real.
            const observer = typeof ResizeObserver !== 'undefined'
                ? new ResizeObserver(entries => {
                    if (!this.pinnedToBottom()) return;
                    const resized = entries.some(entry => entry.target === element);
                    if (resized || performance.now() - this.lastContentChange < FOLLOW_WINDOW_MS) this.scrollToBottom();
                })
                : null;
            observer?.observe(element);
            observer?.observe(content);

            onCleanup(() => {
                element.removeEventListener('scroll', onScroll);
                observer?.disconnect();
            });
        });

        effect(() => {
            const session = this.session();
            const last = session.messages[session.messages.length - 1];
            const tick = session.messages.length
                + (last?.content.length ?? 0)
                + (last?.reasoning?.length ?? 0)
                + (last?.isStreaming ? 1 : 0);
            void tick;
            this.lastContentChange = performance.now();

            // Un mensaje propio nuevo (o cambiar de sesión) vuelve a enganchar el seguimiento.
            const lastUser = [...session.messages].reverse().find(message => message.role === 'user')?.id ?? '';
            if (session.id !== this.lastSessionId || lastUser !== this.lastUserMessageId) {
                this.lastSessionId = session.id;
                this.lastUserMessageId = lastUser;
                this.pinnedToBottom.set(true);
            }

            requestAnimationFrame(() => {
                if (this.pinnedToBottom()) this.scrollToBottom();
            });
        });
    }

    scrollToBottom(): void {
        const element = this.messagesContainer()?.nativeElement;
        if (!element) return;
        this.pinnedToBottom.set(true);
        element.scrollTop = element.scrollHeight;
        this.remember(element);
    }

    private remember(element: HTMLElement): void {
        this.lastScrollTop = element.scrollTop;
        this.lastScrollHeight = element.scrollHeight;
    }

    openSettings(): void {
        this.configStore.update('activeSessionId', this.session().id);
        this.ui.set('drawerOpen', true);
    }

    deleteMessage(messageId: string): void {
        this.sessionStore.deleteMessage(this.session().id, messageId);
    }

    continueMessage(messageId: string): void {
        void this.orchestrator.continueMessage(this.session().id, messageId);
    }

    retryMessage(messageId: string): void {
        void this.orchestrator.retry(this.session().id, messageId);
    }
}
