import {
    IsOptional,
    IsString,
    IsUUID,
    Matches,
    MaxLength,
} from 'class-validator';

export class UpdateDataEntryDto {
    @IsOptional()
    @IsString()
    @Matches(
        /^-?\d{1,14}(\.\d{1,6})?$/,
        {
            message: 'value must be a valid number with up to 6 decimal places',
        },
    )
    value?: string;

    @IsOptional()
    @IsString()
    @Matches(
        /^(\d{4}(-\d{2}|-Q[1-4])?)$/,
        {
            message: 'periodKey must be YYYY, YYYY-MM, or YYYY-Q1 to YYYY-Q4',
        },
    )
    periodKey?: string;

    @IsOptional()
    @IsString()
    @MaxLength(5000)
    notes?: string | null;

    @IsOptional()
    @IsUUID()
    dataCollectorId?: string;
}