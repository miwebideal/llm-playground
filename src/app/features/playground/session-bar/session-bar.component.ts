// src/app/features/playground/session-bar/session-bar.component.ts

import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LucideChevronUp, LucideCopy } from '@lucide/angular';
import { SESSION_IDS } from '../../../core/models';
import { ModelRegistryService } from '../../../core/registry/model-registry.service';
import { ClipboardService } from '../../../core/services/clipboard.service';
import { MetricsService, RunStats, WinnerCriterion } from '../../../core/services/metrics.service';
import { ConfigStore } from '../../../core/stores/config.store';
import { SessionStore } from '../../../core/stores/session.store';
import { modeSessions } from '../../../core/state/session.selectors';
import { InfoTipComponent } from '../../../components/info-tip/info-tip.component';
import { HELP } from '../../../constants/help.constants';
import { formatCost, formatMs, formatTokens } from '../../../utils/format.utils';

interface Lane extends RunStats {
    sessionId: string;
    label: string;
    color: string;
    offset: number;
    width: number;
}

interface TurnRow {
    id: string;
    number: number;
    prompt: string;
    a: string;
    b: string;
    winner: 'a' | 'b' | 'tie' | null;
}

export const CRITERIA: { id: WinnerCriterion; label: string }[] = [
    { id: 'totalTime', label: 'Total' },
    { id: 'ttft', label: 'Primer token' },
    { id: 'tps', label: 't/s' },
    { id: 'cost', label: 'Costo' }
];

/** Franja de resumen de las ventanas visibles: una línea cerrada, se despliega hacia arriba. */
@Component({
    selector: 'app-session-bar',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [InfoTipComponent, LucideChevronUp, LucideCopy],
    templateUrl: './session-bar.component.html'
})
export class SessionBarComponent {

    private sessionStore = inject(SessionStore);
    private configStore = inject(ConfigStore);
    private metrics = inject(MetricsService);
    private registry = inject(ModelRegistryService);
    private clipboard = inject(ClipboardService);

    readonly help = HELP;
    readonly open = signal(false);
    readonly fmtCost = formatCost;
    readonly fmtMs = formatMs;
    readonly fmtTokens = formatTokens;

    /** Sólo lo que está en pantalla: nunca aparece un modelo de otro modo o de un chat anterior. */
    private readonly visible = computed(() => modeSessions(this.sessionStore.sessions(), this.configStore.state().isCompareMode));

    readonly totals = computed(() => {
        let replies = 0;
        let tokens = 0;
        let cost = 0;
        for (const session of this.visible()) {
            for (const message of session.messages) {
                if (message.role !== 'assistant' || !message.metrics || message.isStreaming) continue;
                replies++;
                tokens += (message.metrics.tokensIn ?? 0) + (message.metrics.tokensOut ?? 0);
                cost += this.metrics.getCostValue(message.metrics, message.provider ?? session.providerId, message.model ?? session.model) ?? 0;
            }
        }
        return { replies, tokens, cost };
    });

    readonly lanes = computed<Lane[]>(() => {
        const rows = this.visible()
            .map(session => ({ session, stats: this.metrics.statsFor(session) }))
            .filter((row): row is { session: typeof row.session; stats: RunStats } =>
                !!row.stats && !row.stats.hasError && !!row.stats.totalTime);
        const max = Math.max(1, ...rows.map(row => row.stats.totalTime ?? 0));
        return rows.map(({ session, stats }) => ({
            ...stats,
            sessionId: session.id,
            label: this.registry.resolve({ providerId: stats.provider, model: stats.model }).label,
            color: session.id === SESSION_IDS.b ? 'var(--model-b)' : 'var(--model-a)',
            offset: ((stats.ttft ?? 0) / max) * 100,
            width: Math.max(2, (((stats.totalTime ?? 0) - (stats.ttft ?? 0)) / max) * 100)
        }));
    });

    readonly fastest = computed(() => {
        const lanes = this.lanes();
        if (lanes.length < 2) return null;
        return [...lanes].sort((a, b) => (a.totalTime ?? Infinity) - (b.totalTime ?? Infinity))[0];
    });

    readonly cheapest = computed(() => {
        const lanes = this.lanes().filter(lane => lane.cost !== null);
        if (lanes.length < 2) return null;
        return [...lanes].sort((a, b) => (a.cost ?? Infinity) - (b.cost ?? Infinity))[0];
    });

    readonly criteria = CRITERIA;
    readonly criterion = signal<WinnerCriterion>('totalTime');

    /** Turnos que recibieron las dos columnas; sólo en modo dividido. */
    private readonly turns = computed(() => {
        const [a, b] = this.visible();
        return this.configStore.state().isCompareMode && a && b ? this.metrics.turns(a, b) : [];
    });

    readonly turnRows = computed<TurnRow[]>(() => {
        const criterion = this.criterion();
        return this.turns().map((turn, index) => ({
            id: turn.id,
            number: index + 1,
            prompt: turn.prompt.replace(/\s+/g, ' ').trim() || '(solo imágenes)',
            a: this.valueLabel(turn.a, criterion),
            b: this.valueLabel(turn.b, criterion),
            winner: this.metrics.turnWinner(turn, criterion)
        }));
    });

    readonly score = computed(() => {
        const rows = this.turnRows();
        return { a: rows.filter(row => row.winner === 'a').length, b: rows.filter(row => row.winner === 'b').length };
    });

    /** Lleva las dos columnas a la pregunta de ese turno. */
    jumpTo(messageId: string): void {
        document.querySelectorAll<HTMLElement>(`[data-message-id="${CSS.escape(messageId)}"]`)
            .forEach(element => element.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    }

    private valueLabel(stats: RunStats, criterion: WinnerCriterion): string {
        if (stats.hasError) return 'error';
        if (criterion === 'totalTime') return formatMs(stats.totalTime);
        if (criterion === 'ttft') return formatMs(stats.ttft);
        if (criterion === 'tps') return stats.tps === null ? '—' : `${stats.tps.toFixed(0)} t/s`;
        return stats.costLabel ?? '—';
    }

    async copy(): Promise<void> {
        const lines = this.lanes().map(lane =>
            `${lane.label} (${lane.provider}) · TTFT ${formatMs(lane.ttft)} · total ${formatMs(lane.totalTime)} · ${lane.tps?.toFixed(1) ?? '—'} t/s · ${lane.tokensOut ?? '—'} tok · ${lane.costLabel ?? '—'}`
        );
        await this.clipboard.copy(lines.join('\n'), 'Resumen copiado');
    }
}
