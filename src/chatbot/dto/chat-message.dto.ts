import { Transform } from 'class-transformer';
import {
    IsNotEmpty,
    IsOptional,
    IsString,
    IsUUID,
    MaxLength,
    MinLength,
} from 'class-validator';

export class ChatMessageDto {
    @Transform(({ value }) =>
        typeof value === 'string' ? value.trim() : value,
    )
    @IsString()
    @IsNotEmpty({ message: 'question must not be empty' })
    @MinLength(1)
    @MaxLength(10000)
    question!: string;

    @IsOptional()
    @IsUUID()
    conversationId?: string;
}
