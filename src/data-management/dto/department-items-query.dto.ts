import { Type } from 'class-transformer';

import {
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    Matches,
    Max,
    MaxLength,
    Min,
} from 'class-validator';

import {
    DataFrequency,
} from '../../generated/prisma/enums.js';

export class DepartmentItemsQueryDto {
    @IsOptional()
    @IsString()
    @Matches(/^\d{4}$/, {
        message: 'year must be in YYYY format',
    })
    year?: string;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    search?: string;

    @IsOptional()
    @IsIn([
        'E',
        'S',
        'G',
        'ENVIRONMENTAL',
        'SOCIAL',
        'GOVERNANCE',
    ])
    category?: string;

    @IsOptional()
    @IsIn(Object.values(DataFrequency))
    frequency?: DataFrequency;

    @IsOptional()
    @IsIn(['COMPLETE', 'IN_PROGRESS', 'MISSING'])
    status?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page?: number;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limit?: number;
}
