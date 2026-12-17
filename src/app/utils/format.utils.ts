// src/app/utils/format.utils.ts

export function formatCost(value: number | null | undefined): string {
    if (value == null) return '—';
    if (value === 0) return '$0';
    if (value < 0.0001) return '< $0.0001';
    return value < 1 ? `$${value.toFixed(4)}` : `$${value.toFixed(2)}`;
}

export function formatMs(value: number | null | undefined): string {
    if (value == null) return '—';
    return value < 1000 ? `${Math.round(value)}ms` : `${(value / 1000).toFixed(1)}s`;
}

export function formatTokens(value: number | null | undefined): string {
    if (value == null) return '—';
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
    return String(value);
}

const MEBI = 1_048_576;
const KIBI = 1024;

/** Los proveedores usan potencias de 2 (1.048.576 = "1M", 262.144 = "256k") o decimales (1.050.000 = "1.05M"). */
export function formatContext(value: number | undefined): string | null {
    if (!value) return null;
    const mebis = Math.round(value / MEBI);
    if (mebis >= 1 && Math.abs(value - mebis * MEBI) <= 1) return `${mebis}M`;
    if (value >= 1_000_000) return `${parseFloat((value / 1_000_000).toFixed(2))}M`;
    if (value % 1000 !== 0 && value % KIBI === 0) return `${value / KIBI}k`;
    return `${Math.round(value / 1000)}k`;
}

/** `sk-proj-abc…wxyz` → `sk-p••••wxyz`. Nunca muestra la key completa. */
export function maskSecret(value: string): string {
    if (!value) return '';
    if (value.length <= 8) return '••••••••';
    return `${value.slice(0, 4)}••••${value.slice(-4)}`;
}
