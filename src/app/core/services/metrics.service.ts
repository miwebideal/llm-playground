// src/app/core/services/metrics.service.ts

import { Injectable, inject } from '@angular/core';
import { ChatSession, Message, MessageMetrics } from '../models';
import { ModelRegistryService } from '../registry/model-registry.service';

export interface RunStats {
    sessionId: string;
    name: string;
    model: string;
    provider: string;
    ttft: number | null;
    totalTime: number | null;
    tokensIn: number | null;
    tokensOut: number | null;
    estimated: boolean;
    tps: number | null;
    cost: number | null;
    costLabel: string | null;
    hasError: boolean;
}

export type WinnerCriterion = 'totalTime' | 'ttft' | 'cost' | 'tps';

/** Una pregunta mandada a las dos columnas, con la respuesta de cada una. */
export interface Turn {
    /** Id del mensaje del usuario, igual en las dos columnas. */
    id: string;
    prompt: string;
    a: RunStats;
    b: RunStats;
}

@Injectable({ providedIn: 'root' })
export class MetricsService {

    private registry = inject(ModelRegistryService);

    getTPS(metrics?: MessageMetrics | null): number | null {
        if (metrics?.tokensOut == null || metrics.totalTime == null || metrics.ttft == null) return null;
        const generationMs = metrics.totalTime - metrics.ttft;
        if (generationMs <= 0) return null;
        return metrics.tokensOut / (generationMs / 1000);
    }

    formatTPS(metrics?: MessageMetrics | null): string | null {
        const tps = this.getTPS(metrics);
        return tps === null ? null : tps.toFixed(1);
    }

    getCostValue(metrics?: MessageMetrics | null, providerId?: string, model?: string): number | null {
        if (metrics?.tokensIn == null || metrics.tokensOut == null || !providerId || !model) return null;
        const pricing = this.registry.pricing(providerId, model);
        if (!pricing) return null;
        const cached = Math.min(metrics.tokensCached ?? 0, metrics.tokensIn);
        return ((metrics.tokensIn - cached) / 1_000_000) * pricing.input
            + (cached / 1_000_000) * (pricing.cachedInput ?? pricing.input)
            + (metrics.tokensOut / 1_000_000) * pricing.output;
    }

    formatCost(metrics?: MessageMetrics | null, providerId?: string, model?: string): string | null {
        const total = this.getCostValue(metrics, providerId, model);
        if (total === null) return null;
        if (total > 0 && total < 0.0001) return '< $0.0001';
        return '$' + total.toFixed(4);
    }

    lastValidAssistant(session: ChatSession): Message | null {
        for (let i = session.messages.length - 1; i >= 0; i--) {
            const message = session.messages[i];
            if (message.role === 'assistant' && !message.isStreaming) return message;
        }
        return null;
    }

    statsFor(session: ChatSession): RunStats | null {
        const message = this.lastValidAssistant(session);
        return message ? this.statsOf(session, message) : null;
    }

    /**
     * Empareja las preguntas que se mandaron a las dos columnas (comparten el id del mensaje
     * del usuario) con la respuesta terminada de cada lado. Turnos sin las dos respuestas no entran.
     */
    turns(a: ChatSession, b: ChatSession): Turn[] {
        const repliesB = this.repliesByPrompt(b);
        const result: Turn[] = [];
        for (const [promptId, replyA] of this.repliesByPrompt(a)) {
            const replyB = repliesB.get(promptId);
            if (!replyB) continue;
            const statsA = this.statsOf(a, replyA.reply);
            const statsB = this.statsOf(b, replyB.reply);
            result.push({ id: promptId, prompt: replyA.prompt, a: statsA, b: statsB });
        }
        return result;
    }

    /** Ganador de un turno; una respuesta con error pierde contra una sin error. */
    turnWinner(turn: Turn, criterion: WinnerCriterion): 'a' | 'b' | 'tie' | null {
        if (turn.a.hasError && turn.b.hasError) return null;
        if (turn.a.hasError) return 'b';
        if (turn.b.hasError) return 'a';
        return this.winner(turn.a, turn.b, criterion);
    }

    private repliesByPrompt(session: ChatSession): Map<string, { prompt: string; reply: Message }> {
        const replies = new Map<string, { prompt: string; reply: Message }>();
        let prompt: Message | null = null;
        for (const message of session.messages) {
            if (message.role === 'user') {
                prompt = message;
            } else if (prompt && !message.isStreaming && !replies.has(prompt.id)) {
                replies.set(prompt.id, { prompt: prompt.content, reply: message });
            }
        }
        return replies;
    }

    private statsOf(session: ChatSession, message: Message): RunStats {
        const model = message.model || session.model;
        const provider = message.provider || session.providerId;
        return {
            sessionId: session.id,
            name: session.name,
            model: model || '—',
            provider: provider || '—',
            ttft: message.metrics?.ttft ?? null,
            totalTime: message.metrics?.totalTime ?? null,
            tokensIn: message.metrics?.tokensIn ?? null,
            tokensOut: message.metrics?.tokensOut ?? null,
            estimated: !!message.metrics?.estimated,
            tps: this.getTPS(message.metrics),
            cost: this.getCostValue(message.metrics, provider, model),
            costLabel: this.formatCost(message.metrics, provider, model),
            hasError: !!message.error
        };
    }

    winner(a: RunStats, b: RunStats, criterion: WinnerCriterion = 'totalTime'): 'a' | 'b' | 'tie' | null {
        const va = this.value(a, criterion);
        const vb = this.value(b, criterion);
        if (va === null && vb === null) return null;
        if (va === null) return 'b';
        if (vb === null) return 'a';
        if (va === vb) return 'tie';
        if (criterion === 'tps') return va > vb ? 'a' : 'b';
        return va < vb ? 'a' : 'b';
    }

    private value(stats: RunStats, criterion: WinnerCriterion): number | null {
        if (criterion === 'totalTime') return stats.totalTime;
        if (criterion === 'ttft') return stats.ttft;
        if (criterion === 'cost') return stats.cost;
        return stats.tps;
    }
}
