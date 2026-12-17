// src/app/core/models/config.model.ts

export interface GlobalConfig {
    includeHistory: boolean;
    streamMode: boolean;
    isCompareMode: boolean;
    includeReasoningExport: boolean;
    activeSessionId: string;
    /** Ancho de la columna A en modo dividido, en %. */
    splitWidth: number;
    /** Versión de las preferencias guardadas, para migrar valores por defecto. */
    schema?: number;
}

export const DEFAULT_CONFIG: GlobalConfig = {
    includeHistory: true,
    streamMode: true,
    isCompareMode: false,
    includeReasoningExport: true,
    activeSessionId: 'session-a',
    splitWidth: 50,
    schema: 2
};
