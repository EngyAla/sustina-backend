import {
    IsIn,
    IsOptional,
    IsString,
    MaxLength,
} from 'class-validator';

export class ReviewSupplierDocumentDto {
    @IsIn(['APPROVED', 'REJECTED'])
    reviewStatus: 'APPROVED' | 'REJECTED';

    @IsOptional()
    @IsString()
    @MaxLength(1000)
    reviewNotes?: string;
}
