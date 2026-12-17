import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsObject,
} from 'class-validator';

export class ConfirmSupplierImportDto {
    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(500)
    @IsObject({ each: true })
    rows: Record<string, unknown>[];
}