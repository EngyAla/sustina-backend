import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseUUIDPipe,
    Post,
    Query,
    Req,
    UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ChatbotService } from './chatbot.service.js';
import { ChatMessageDto } from './dto/chat-message.dto.js';
import { QueryConversationsDto } from './dto/query-conversations.dto.js';

interface AuthenticatedRequest {
    user: {
        id: string;
        email: string;
        role: string;
        organizationId: string | null;
    };
}

@Controller('chatbot')
@UseGuards(JwtAuthGuard)
export class ChatbotController {
    constructor(private readonly chatbotService: ChatbotService) {}

    // POST /api/chatbot/chat
    @Post('chat')
    @HttpCode(HttpStatus.OK)
    chat(@Req() req: AuthenticatedRequest, @Body() dto: ChatMessageDto) {
        return this.chatbotService.sendMessage(req.user, dto);
    }

    // GET /api/chatbot/conversations?page=1&limit=20
    @Get('conversations')
    findAllConversations(
        @Req() req: AuthenticatedRequest,
        @Query() query: QueryConversationsDto,
    ) {
        return this.chatbotService.findAllConversations(req.user, query);
    }

    // GET /api/chatbot/conversations/:id
    @Get('conversations/:id')
    findOneConversation(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        return this.chatbotService.findOneConversation(req.user, id);
    }

    // DELETE /api/chatbot/conversations/:id
    @Delete('conversations/:id')
    deleteConversation(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        return this.chatbotService.deleteConversation(req.user, id);
    }
}
