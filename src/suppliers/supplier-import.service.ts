import {
    BadRequestException,
    Injectable,
    UnprocessableEntityException,
} from '@nestjs/common';

import ExcelJS from 'exceljs';

import { PrismaService } from '../prisma/prisma.service.js';
import { MalwareScannerService } from '../malware-scanner/malware-scanner.service.js';

import { ConfirmSupplierImportDto } from './dto/confirm-supplier-import.dto.js';


const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_ROWS = 500;

const REQUIRED_HEADERS = [
    'supplier name',
    'description',
    'category',
    'address',
];

interface SupplierImportRow {
    rowNumber: number;
    name: string;
    description: string;
    category: string;
    address: string;
    email: string | null;
    phone: string | null;
    country: string | null;
}

@Injectable()
export class SupplierImportService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly malwareScannerService: MalwareScannerService,
    ) {}

    async preview(file: Express.Multer.File, organizationId: string) {
        if (!file || !file.buffer) {
        throw new BadRequestException('Excel file is required');
        }

        if (file.size > MAX_FILE_SIZE) {
        throw new BadRequestException(
            'Excel file cannot exceed 10 MB',
        );
        }

        if (!file.originalname.toLowerCase().endsWith('.xlsx')) {
        throw new BadRequestException(
            'Only .xlsx Excel files are allowed',
        );
        }

        // Validate the actual ZIP-based XLSX file signature.
        const isZipFile =
        file.buffer.length >= 4 &&
        file.buffer[0] === 0x50 &&
        file.buffer[1] === 0x4b &&
        [0x03, 0x05, 0x07].includes(file.buffer[2]) &&
        [0x04, 0x06, 0x08].includes(file.buffer[3]);

        if (!isZipFile) {
        throw new BadRequestException(
            'Invalid Excel file content',
        );
        }

        // Scan before parsing.
        const scanStatus =
        await this.malwareScannerService.scanBuffer(file.buffer);

        if (scanStatus === 'INFECTED') {
        throw new UnprocessableEntityException(
            'The uploaded file was rejected because malware was detected',
        );
        }

        const workbook = new ExcelJS.Workbook();

        try {
        await workbook.xlsx.load(
            file.buffer as unknown as Parameters<typeof workbook.xlsx.load>[0],
        );
        } catch {
        throw new BadRequestException(
            'Unable to read the Excel file',
        );
        }

        const worksheet = workbook.worksheets[0];

        if (!worksheet) {
        throw new BadRequestException(
            'The Excel file does not contain a worksheet',
        );
        }

        if (worksheet.rowCount > MAX_ROWS + 1) {
        throw new BadRequestException(
            `Excel file cannot contain more than ${MAX_ROWS} data rows`,
        );
        }

        const headerRow = worksheet.getRow(1);

        const headerValues: unknown[] = Array.isArray(headerRow.values)
        ? headerRow.values
        : [];

        const headers = headerValues
        .slice(1)
        .map((value) => String(value ?? '').trim().toLowerCase());

        const headerIndexes = new Map<string, number>();

        headers.forEach((header, index) => {
        if (header) {
            headerIndexes.set(header, index + 1);
        }
        });

        const missingHeaders = REQUIRED_HEADERS.filter(
        (header) => !headerIndexes.has(header),
        );

        if (missingHeaders.length > 0) {
        throw new BadRequestException({
            message: 'Excel file is missing required columns',
            missingHeaders,
        });
        }

        const categories =
        await this.prisma.supplierCategory.findMany({
            where: { isActive: true },
            select: { id: true, name: true },
        });

        const categoryMap = new Map(
        categories.map((category) => [
            category.name.trim().toLowerCase(),
            category,
        ]),
        );

        const existingSuppliers =
        await this.prisma.supplier.findMany({
            where: {
            organizationId,
            deletedAt: null,
            },
            select: { name: true },
        });

        const existingNames = new Set(
        existingSuppliers.map((supplier) =>
            supplier.name.trim().toLowerCase(),
        ),
        );

        const seenNames = new Set<string>();

        const rows: Array<{
        rowNumber: number;
        status: 'VALID' | 'INVALID';
        data: SupplierImportRow;
        errors: string[];
        }> = [];

        for (
        let rowNumber = 2;
        rowNumber <= worksheet.rowCount;
        rowNumber++
        ) {
        const row = worksheet.getRow(rowNumber);

        const getValue = (header: string): string => {
            const column = headerIndexes.get(header);

            if (!column) return '';

            return String(row.getCell(column).text ?? '').trim();
        };

        const data: SupplierImportRow = {
            rowNumber,
            name: getValue('supplier name'),
            description: getValue('description'),
            category: getValue('category'),
            address: getValue('address'),
            email: getValue('email') || null,
            phone: getValue('phone') || null,
            country: getValue('country') || null,
        };

        if (
            !data.name &&
            !data.description &&
            !data.category &&
            !data.address &&
            !data.email &&
            !data.phone &&
            !data.country
        ) {
            continue;
        }

        const errors: string[] = [];

        if (data.name.length < 2 || data.name.length > 150) {
            errors.push('Supplier Name must be between 2 and 150 characters');
        }

        if (
            data.description.length < 2 ||
            data.description.length > 1000
        ) {
            errors.push('Description must be between 2 and 1000 characters');
        }

        if (!data.address || data.address.length < 3 || data.address.length > 500) {
            errors.push('Address must be between 3 and 500 characters');
        }

        if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
            errors.push('Invalid email address');
        }

        if (data.email && data.email.length > 254) {
            errors.push('Email cannot exceed 254 characters');
        }

        if (data.phone && data.phone.length > 30) {
            errors.push('Phone cannot exceed 30 characters');
        }

        if (data.country && data.country.length > 100) {
            errors.push('Country cannot exceed 100 characters');
        }

        const normalizedName = data.name.toLowerCase();

        if (data.name && existingNames.has(normalizedName)) {
            errors.push('Supplier already exists in this organization');
        }

        if (data.name && seenNames.has(normalizedName)) {
            errors.push('Duplicate supplier name in this Excel file');
        }

        if (data.name) {
            seenNames.add(normalizedName);
        }

        const category = categoryMap.get(
            data.category.toLowerCase(),
        );

        if (!category) {
            errors.push('Invalid or inactive supplier category');
        }

        rows.push({
            rowNumber,
            status: errors.length === 0 ? 'VALID' : 'INVALID',
            data,
            errors,
        });
        }

        return {
        message: 'Excel preview generated successfully',
        summary: {
            totalRows: rows.length,
            validRows: rows.filter((row) => row.status === 'VALID').length,
            invalidRows: rows.filter((row) => row.status === 'INVALID').length,
        },
        rows,
        };
    }

    async confirmImport(
        organizationId: string,
        dto: ConfirmSupplierImportDto,
    ) {
        const rows = dto.rows;

        return this.prisma.$transaction(async (tx) => {
            const categories = await tx.supplierCategory.findMany({
                where: { isActive: true },
                select: { id: true, name: true },
            });

            const categoryMap = new Map(
                categories.map((category) => [
                    category.name.trim().toLowerCase(),
                    category,
                ]),
            );

            const existingSuppliers = await tx.supplier.findMany({
                where: {
                    organizationId,
                    deletedAt: null,
                },
                select: { name: true },
            });

            const existingNames = new Set(
                existingSuppliers.map((supplier) =>
                    supplier.name.trim().toLowerCase(),
                ),
            );

            const seenNames = new Set<string>();

            const importedSuppliers = [];
            const skippedRows: Array<{
                rowNumber: number | null;
                name: string | null;
                reason: string;
            }> = [];

            const validRows: Array<{
                rowNumber: number;
                name: string;
                description: string;
                categoryId: string;
                address: string;
                email: string | null;
                phone: string | null;
                country: string | null;
            }> = [];

            // Validate rows and identify duplicates.
            for (const row of rows) {
                const rowNumber =
                    typeof row.rowNumber === 'number' &&
                    Number.isInteger(row.rowNumber)
                        ? row.rowNumber
                        : null;

                const name =
                    typeof row.name === 'string' ? row.name.trim() : '';

                const description =
                    typeof row.description === 'string'
                        ? row.description.trim()
                        : '';

                const categoryName =
                    typeof row.category === 'string'
                        ? row.category.trim()
                        : '';

                const address =
                    typeof row.address === 'string'
                        ? row.address.trim()
                        : '';

                const email =
                    typeof row.email === 'string' && row.email.trim()
                        ? row.email.trim()
                        : null;

                const phone =
                    typeof row.phone === 'string' && row.phone.trim()
                        ? row.phone.trim()
                        : null;

                const country =
                    typeof row.country === 'string' && row.country.trim()
                        ? row.country.trim()
                        : null;

                const errors: string[] = [];

                if (rowNumber === null || rowNumber < 2) {
                    errors.push('Invalid Excel row number');
                }

                if (name.length < 2 || name.length > 150) {
                    errors.push(
                        'Supplier Name must be between 2 and 150 characters',
                    );
                }

                if (description.length < 2 || description.length > 1000) {
                    errors.push(
                        'Description must be between 2 and 1000 characters',
                    );
                }

                if (address.length < 3 || address.length > 500) {
                    errors.push(
                        'Address must be between 3 and 500 characters',
                    );
                }

                if (email && (
                    email.length > 254 ||
                    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
                )) {
                    errors.push('Invalid email address');
                }

                if (phone && phone.length > 30) {
                    errors.push('Phone cannot exceed 30 characters');
                }

                if (country && country.length > 100) {
                    errors.push('Country cannot exceed 100 characters');
                }

                const normalizedName = name.toLowerCase();

                if (name && existingNames.has(normalizedName)) {
                    errors.push(
                        'Supplier already exists in this organization',
                    );
                }

                if (name && seenNames.has(normalizedName)) {
                    errors.push('Duplicate supplier name in import rows');
                }

                if (name) {
                    seenNames.add(normalizedName);
                }

                const category = categoryMap.get(
                    categoryName.toLowerCase(),
                );

                if (!category) {
                    errors.push('Invalid or inactive supplier category');
                }

                if (errors.length > 0) {
                    skippedRows.push({
                        rowNumber,
                        name: name || null,
                        reason: errors.join('; '),
                    });
                    continue;
                }

                validRows.push({
                    rowNumber: rowNumber!,
                    name,
                    description,
                    categoryId: category!.id,
                    address,
                    email,
                    phone,
                    country,
                });
            }

            // Create only valid, non-duplicate suppliers.
            for (const row of validRows) {
                const counter = await tx.supplierCodeCounter.upsert({
                    where: { organizationId },
                    update: {
                        currentValue: { increment: 1 },
                    },
                    create: {
                        organizationId,
                        currentValue: 1,
                    },
                    select: { currentValue: true },
                });

                const supplierCode = `SUP-${String(
                    counter.currentValue,
                ).padStart(6, '0')}`;

                const supplier = await tx.supplier.create({
                    data: {
                        supplierCode,
                        name: row.name,
                        description: row.description,
                        address: row.address,
                        email: row.email,
                        phone: row.phone,
                        country: row.country,
                        organizationId,
                        categoryId: row.categoryId,
                    },
                    select: {
                        id: true,
                        supplierCode: true,
                        name: true,
                        esgDataStatus: true,
                        category: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                });

                importedSuppliers.push(supplier);
            }

            return {
                message:
                    skippedRows.length > 0
                        ? 'Import completed with some skipped rows'
                        : 'Suppliers imported successfully',
                summary: {
                    totalRows: rows.length,
                    importedCount: importedSuppliers.length,
                    skippedCount: skippedRows.length,
                },
                importedSuppliers,
                skippedRows,
            };
        });
    }
}
