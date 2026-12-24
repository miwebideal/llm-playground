// src/app/constants/releases.constants.ts

export interface Release {
    version: string;
    /** YYYY-MM-DD */
    date: string;
    items: string[];
}

/** La primera es la actual. Al publicar algo nuevo se agrega arriba y se sube la versión en package.json. */
export const RELEASES: Release[] = [
    {
        version: '1.1.2',
        date: '2026-12-24',
        items: [
            '12 modelos sumados, entre ellos MiniMax M4 en Fireworks, Claude Opus 5.6 y Sonnet 5.6, Gemini Helium, Mistral 5 y Muse Ember 1.1.',
            'Precios revisados contra cada proveedor el 24/12: bajaron DeepSeek V4.1 Flash y GLM 5.3 en DeepInfra.'
        ]
    },
    {
        version: '1.1.1',
        date: '2026-12-17',
        items: [
            'La cabecera de cada columna queda solo para proveedor y modelo; el resto se ajusta en Configurar.',
            'Modelos muestra el catálogo tal cual, sin el paso de verificar disponibilidad.',
            'Se quitó Importar: el playground arranca siempre de cero y Exportar sigue igual.'
        ]
    },
    {
        version: '1.1.0',
        date: '2026-12-17',
        items: [
            'Comparación por turno en el modo dividido: quién ganó cada pregunta y el marcador de la charla.',
            'Divisor para darle más ancho a una columna (doble clic lo vuelve al medio).',
            '12 modelos nuevos, entre ellos GPT-6.3 Astra, DeepSeek V4.1 Flash 1214, Qwen 4 (35B) y Grok 4.7.',
            'Precios revisados contra cada proveedor el 16/12.',
            'Modelos entra en pantalla y marca lo nuevo.',
            'Ajustes se abre en una ventana y cada columna lleva el color de su modelo.',
            'Único y Dividir tienen cada uno sus modelos; la cabecera de cada columna cambia modelo y temperatura al toque, y Configurar guarda solo al tocar Guardar.',
            'Ayuda ⓘ en parámetros, métricas y modelos, y el resumen va en su propia franja arriba del mensaje.',
            'Arreglos: el chat se guarda aunque cierres la pestaña enseguida y el botón de copiar código anda siempre.'
        ]
    }
];

export const APP_VERSION = RELEASES[0].version;
