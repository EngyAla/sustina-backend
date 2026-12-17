import {
    IsEmail,
    IsOptional,
    IsString,
    IsUUID,
    MaxLength,
    MinLength,
} from 'class-validator';

export class CreateSupplierDto {
    @IsString()
    @MinLength(2)
    @MaxLength(150)
    name: string;

    @IsString()
    @MinLength(2)
    @MaxLength(1000)
    description: string;

    @IsUUID()
    categoryId: string;

    @IsString()
    @MinLength(3)
    @MaxLength(500)
    address: string;

    @IsOptional()
    @IsEmail()
    @MaxLength(254)
    email?: string;

    @IsOptional()
    @IsString()
    @MaxLength(30)
    phone?: string;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    country?: string;
}
