// src/app/features/shell/whats-new/whats-new.component.ts

import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideSparkles, LucideX } from '@lucide/angular';
import { APP_VERSION, RELEASES } from '../../../constants/releases.constants';
import { UiStore } from '../../../core/stores/ui.store';

@Component({
    selector: 'app-whats-new',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink, LucideSparkles, LucideX],
    templateUrl: './whats-new.component.html',
    host: { '(document:keydown.escape)': 'open.set(false)' }
})
export class WhatsNewComponent {

    /** El rail está expandido: se muestra el texto al lado del ícono. */
    expanded = input(true);

    readonly ui = inject(UiStore);
    readonly open = signal(false);
    readonly version = APP_VERSION;
    readonly latest = RELEASES[0];
    readonly latestDate = RELEASES[0].date.split('-').reverse().join('/');

    toggle(): void {
        this.open.update(value => !value);
        if (this.open()) this.ui.markReleaseSeen();
    }
}
