import {
    BadGatewayException,
    ForbiddenException,
    GatewayTimeoutException,
    Injectable,
    Logger,
    NotFoundException,
    ServiceUnavailableException,
    UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { ChatMessageRole } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ChatMessageDto } from './dto/chat-message.dto.js';
import { QueryConversationsDto } from './dto/query-conversations.dto.js';

const DEFAULT_TIMEOUT_MS = 30000;
const MAX_HISTORY_TURNS = 50;

export interface ChatbotUser {
    id: string;
    organizationId: string | null;
}

interface ExternalHistoryTurn {
    question: string;
    answer: string;
}

interface ExternalEsgChatResponse {
    answer: string;
}

@Injectable()
export class ChatbotService {
    private readonly logger = new Logger(ChatbotService.name);

    constructor(
        private readonly configService: ConfigService,
        private readonly prisma: PrismaService,
    ) {}

    private getOrganizationContext(user?: ChatbotUser): {
        userId: string;
        organizationId: string;
    } {
        if (!user?.id || !user.organizationId) {
            throw new ForbiddenException(
                'You are not associated with an organization',
            );
        }

        return {
            userId: user.id,
            organizationId: user.organizationId,
        };
    }

    private getAssistantUrl(): string {
        const rawUrl = this.configService
            .get<string>('ESG_ASSISTANT_API_URL')
            ?.trim();

        if (!rawUrl) {
            this.logger.error('ESG_ASSISTANT_API_URL is not configured');
            throw new ServiceUnavailableException(
                'The assistant is currently unavailable. Please try again later.',
            );
        }

        try {
            const parsed = new URL(rawUrl);

            if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
                throw new Error('Unsupported protocol');
            }

            return parsed.toString();
        } catch {
            this.logger.error(
                'ESG_ASSISTANT_API_URL is not a valid HTTP(S) URL',
            );
            throw new ServiceUnavailableException(
                'The assistant is currently unavailable. Please try again later.',
            );
        }
    }

    private getTimeoutMs(): number {
        const rawTimeout = this.configService.get<string>(
            'ESG_ASSISTANT_TIMEOUT_MS',
            String(DEFAULT_TIMEOUT_MS),
        );

        const timeoutMs = Number(rawTimeout);

        if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
            this.logger.error('ESG_ASSISTANT_TIMEOUT_MS is invalid');
            throw new ServiceUnavailableException(
                'The assistant is currently unavailable. Please try again later.',
            );
        }

        return Math.floor(timeoutMs);
    }

    private isValidResponseBody(
        body: unknown,
    ): body is ExternalEsgChatResponse {
        if (typeof body !== 'object' || body === null || Array.isArray(body)) {
            return false;
        }

        const candidate = body as Record<string, unknown>;

        return (
            typeof candidate.answer === 'string' &&
            candidate.answer.trim().length > 0
        );
    }

    private buildHistoryTurns(
        messages: Array<{ role: ChatMessageRole; content: string }>,
    ): ExternalHistoryTurn[] {
        const turns: ExternalHistoryTurn[] = [];

        for (let i = 0; i < messages.length - 1; i++) {
            const current = messages[i];
            const next = messages[i + 1];

            if (
                current.role === ChatMessageRole.USER &&
                next.role === ChatMessageRole.ASSISTANT
            ) {
                turns.push({
                    question: current.content,
                    answer: next.content,
                });
                i++;
            }
        }

        return turns.slice(-MAX_HISTORY_TURNS);
    }

    private async callExternalAssistant(
        question: string,
        history: ExternalHistoryTurn[],
    ): Promise<string> {
        const assistantUrl = this.getAssistantUrl();
        const timeoutMs = this.getTimeoutMs();

        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
            controller.abort();
        }, timeoutMs);

        let response: Response;

        try {
            response = await fetch(assistantUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({
                    question,
                    history,
                }),
                signal: controller.signal,
            });
        } catch (error) {
            if (error instanceof Error && error.name === 'AbortError') {
                this.logger.warn(
                    `ESG Assistant request timed out after ${timeoutMs}ms`,
                );
                throw new GatewayTimeoutException(
                    'The assistant took too long to respond. Please try again.',
                );
            }

            this.logger.error(
                `Failed to reach ESG Assistant service: ${error instanceof Error ? error.message : 'Unknown error'}`,
            );
            throw new ServiceUnavailableException(
                'The assistant is currently unavailable. Please try again later.',
            );
        } finally {
            clearTimeout(timeoutId);
        }

        if (response.status === 422) {
            this.logger.warn(
                'ESG Assistant returned HTTP 422 validation error',
            );
            throw new UnprocessableEntityException(
                'The assistant could not process this request.',
            );
        }

        if (!response.ok) {
            this.logger.error(
                `ESG Assistant returned unexpected HTTP status ${response.status}`,
            );
            throw new BadGatewayException(
                'The assistant could not respond to this message.',
            );
        }

        let responseBody: unknown;

        try {
            responseBody = await response.json();
        } catch {
            this.logger.error('ESG Assistant returned invalid JSON');
            throw new BadGatewayException(
                'The assistant returned an invalid response.',
            );
        }

        if (!this.isValidResponseBody(responseBody)) {
            this.logger.error(
                'ESG Assistant returned an unexpected response structure',
            );
            throw new BadGatewayException(
                'The assistant returned an invalid response.',
            );
        }

        return responseBody.answer;
    }

    async sendMessage(user: ChatbotUser, dto: ChatMessageDto) {
        const { userId, organizationId } = this.getOrganizationContext(user);

        if (!dto.conversationId) {
            const title = dto.question;
            const answer = await this.callExternalAssistant(dto.question, []);

            // Offset the assistant timestamp by 1ms so USER precedes ASSISTANT deterministically.
            const userTimestamp = new Date();
            const assistantTimestamp = new Date(userTimestamp.getTime() + 1);

            const conversation = await this.prisma.$transaction(async (tx) => {
                return tx.chatConversation.create({
                    data: {
                        title,
                        organizationId,
                        createdById: userId,
                        messages: {
                            create: [
                                {
                                    role: ChatMessageRole.USER,
                                    content: dto.question,
                                    createdAt: userTimestamp,
                                },
                                {
                                    role: ChatMessageRole.ASSISTANT,
                                    content: answer,
                                    createdAt: assistantTimestamp,
                                },
                            ],
                        },
                    },
                    select: {
                        id: true,
                        title: true,
                    },
                });
            });

            return {
                message: 'Assistant response retrieved successfully',
                data: {
                    conversationId: conversation.id,
                    title: conversation.title,
                    answer,
                },
            };
        }

        const existingConversation =
            await this.prisma.chatConversation.findFirst({
                where: {
                    id: dto.conversationId,
                    organizationId,
                },
                select: {
                    id: true,
                    title: true,
                },
            });

        if (!existingConversation) {
            throw new NotFoundException('Conversation not found');
        }

        const storedMessages = await this.prisma.chatMessage.findMany({
            where: {
                conversationId: existingConversation.id,
            },
            orderBy: [{ createdAt: 'asc' }, { role: 'asc' }],
            select: {
                role: true,
                content: true,
            },
        });

        const history = this.buildHistoryTurns(storedMessages);
        const answer = await this.callExternalAssistant(dto.question, history);

        const userTimestamp = new Date();
        const assistantTimestamp = new Date(userTimestamp.getTime() + 1);

        await this.prisma.$transaction(async (tx) => {
            const updated = await tx.chatConversation.updateMany({
                where: {
                    id: existingConversation.id,
                    organizationId,
                },
                data: {
                    updatedAt: assistantTimestamp,
                },
            });

            if (updated.count === 0) {
                throw new NotFoundException('Conversation not found');
            }

            await tx.chatMessage.createMany({
                data: [
                    {
                        conversationId: existingConversation.id,
                        role: ChatMessageRole.USER,
                        content: dto.question,
                        createdAt: userTimestamp,
                    },
                    {
                        conversationId: existingConversation.id,
                        role: ChatMessageRole.ASSISTANT,
                        content: answer,
                        createdAt: assistantTimestamp,
                    },
                ],
            });
        });

        return {
            message: 'Assistant response retrieved successfully',
            data: {
                conversationId: existingConversation.id,
                title: existingConversation.title,
                answer,
            },
        };
    }

    async findAllConversations(
        user: ChatbotUser,
        query: QueryConversationsDto,
    ) {
        const { organizationId } = this.getOrganizationContext(user);

        const page = query.page ?? 1;
        const limit = query.limit ?? 20;
        const skip = (page - 1) * limit;

        const where = {
            organizationId,
        };

        const [conversations, total] = await Promise.all([
            this.prisma.chatConversation.findMany({
                where,
                skip,
                take: limit,
                orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
                select: {
                    id: true,
                    title: true,
                    createdAt: true,
                    updatedAt: true,
                    _count: {
                        select: {
                            messages: true,
                        },
                    },
                },
            }),
            this.prisma.chatConversation.count({ where }),
        ]);

        return {
            message: 'Conversations retrieved successfully',
            data: conversations.map((conversation) => ({
                id: conversation.id,
                title: conversation.title,
                createdAt: conversation.createdAt,
                updatedAt: conversation.updatedAt,
                messagesCount: conversation._count.messages,
            })),
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    async findOneConversation(user: ChatbotUser, conversationId: string) {
        const { organizationId } = this.getOrganizationContext(user);

        const conversation = await this.prisma.chatConversation.findFirst({
            where: {
                id: conversationId,
                organizationId,
            },
            select: {
                id: true,
                title: true,
                createdAt: true,
                updatedAt: true,
                messages: {
                    orderBy: [{ createdAt: 'asc' }, { role: 'asc' }],
                    select: {
                        id: true,
                        role: true,
                        content: true,
                        createdAt: true,
                    },
                },
            },
        });

        if (!conversation) {
            throw new NotFoundException('Conversation not found');
        }

        return {
            message: 'Conversation retrieved successfully',
            data: conversation,
        };
    }

    async deleteConversation(user: ChatbotUser, conversationId: string) {
        const { organizationId } = this.getOrganizationContext(user);

        const deleted = await this.prisma.chatConversation.deleteMany({
            where: {
                id: conversationId,
                organizationId,
            },
        });

        if (deleted.count === 0) {
            throw new NotFoundException('Conversation not found');
        }

        return {
            message: 'Conversation deleted successfully',
        };
    }
}
