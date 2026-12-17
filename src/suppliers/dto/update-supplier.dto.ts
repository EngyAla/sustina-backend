import {
    IsEmail,
    IsString,
    IsUUID,
    MaxLength,
    MinLength,
    ValidateIf,
} from 'class-validator';

export class UpdateSupplierDto {
    @ValidateIf((_, value) => value !== undefined)
    @IsString()
    @MinLength(2)
    @MaxLength(150)
    name?: string;

    @ValidateIf((_, value) => value !== undefined)
    @IsString()
    @MinLength(2)
    @MaxLength(1000)
    description?: string;

    @ValidateIf((_, value) => value !== undefined)
    @IsUUID()
    categoryId?: string;

    @ValidateIf((_, value) => value !== undefined)
    @IsString()
    @MinLength(3)
    @MaxLength(500)
    address?: string;

    @ValidateIf((_, value) => value !== undefined && value !== null)
    @IsEmail()
    @MaxLength(254)
    email?: string | null;

    @ValidateIf((_, value) => value !== undefined && value !== null)
    @IsString()
    @MaxLength(30)
    phone?: string | null;

    @ValidateIf((_, value) => value !== undefined && value !== null)
    @IsString()
    @MaxLength(100)
    country?: string | null;
}