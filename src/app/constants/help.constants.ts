// src/app/constants/help.constants.ts

/** Textos de las burbujas ⓘ. Cortos: una o dos líneas. */
export const HELP = {
    temperature: 'Cuánto se arriesga al elegir palabras. Bajo (0–0.3): respuestas precisas y repetibles. Alto (1+): más variadas y creativas.',
    topP: 'Limita las palabras candidatas a las más probables. 1 = sin límite. Conviene tocar esto o temperature, no los dos.',
    maxTokens: 'Tope de largo de la respuesta, en tokens (~¾ de palabra cada uno). Si se alcanza, la respuesta se corta.',
    reasoningEffort: 'Cuánto "piensa" el modelo antes de responder. Más esfuerzo: mejores respuestas, pero más lentas y caras.',
    jsonMode: 'Obliga a responder con un JSON válido. Pedí en el mensaje qué forma querés.',
    systemPrompt: 'Instrucciones fijas que el modelo lee antes de cada mensaje: rol, tono, idioma, formato.',
    useParams: 'Apagado, no se manda ningún parámetro y el proveedor usa los suyos por defecto.',
    streaming: 'Muestra la respuesta mientras se genera. Necesario para medir el primer token (TTFT).',
    history: 'Manda la charla anterior con cada mensaje. Apagado, cada mensaje va solo y gasta menos.',
    syncParams: 'Los cambios de parámetros se aplican a A y B a la vez, para comparar en igualdad de condiciones.',
    context: 'Cuánto texto entra en total por pedido: tu mensaje, el historial y la respuesta.',
    maxOutput: 'El largo máximo que el modelo puede escribir en una sola respuesta.',
    pricing: 'Precio en dólares por millón de tokens de entrada (lo que mandás) y de salida (lo que responde).',
    ttft: 'Tiempo hasta el primer token: cuánto tarda en empezar a responder.',
    tps: 'Tokens por segundo: la velocidad de escritura una vez que arrancó.',
    lanes: 'Cada barra va desde que llega el primer token hasta que termina la respuesta. Más corta y más a la izquierda: mejor.',
    turns: 'Compara A y B pregunta por pregunta con el criterio elegido. Una respuesta con error pierde ese turno.'
} as const;

export function unsupportedHelp(labels: string[]): string {
    return `Este modelo no admite ${labels.join(', ')}: se omiten al enviar.`;
}
