// src/app/core/services/message-builder.service.ts

import { Injectable, inject } from '@angular/core';
import { ChatSession, GlobalConfig, Message } from '../models';
import { ApiContentPart, ApiMessage } from '../models';
import { ModelRegistryService } from '../registry/model-registry.service';

/** Texto de un mensaje de API, sin contar las imágenes. */
export function textOf(content: ApiMessage['content']): string {
    return typeof content === 'string'
        ? content
        : content.map(part => part.type === 'text' ? part.text : '').join(' ');
}

function withImages(text: string, images: string[] | undefined): string | ApiContentPart[] {
    if (!images?.length) return text;
    return [
        { type: 'text', text },
        ...images.map((url): ApiContentPart => ({ type: 'image_url', image_url: { url } }))
    ];
}

@Injectable({ providedIn: 'root' })
export class MessageBuilderService {

    private registry = inject(ModelRegistryService);

    build(userContent: string, session: ChatSession, config: GlobalConfig, history: Message[], images?: string[]): ApiMessage[] {
        const result: ApiMessage[] = [];
        const capabilities = this.registry.capabilities(session);

        if (session.useParams && capabilities.systemPrompt && session.systemPrompt?.trim()) {
            result.push({ role: 'system', content: session.systemPrompt });
        }

        const vision = this.registry.acceptsImages(session.providerId, session.model);

        if (config.includeHistory) {
            for (const message of history) {
                if (message.error || message.isStreaming || !message.content) continue;
                result.push({ role: message.role, content: withImages(message.content, vision ? message.images : undefined) });
            }
        }

        result.push({ role: 'user', content: withImages(userContent, images) });
        return result;
    }
}
