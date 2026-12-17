import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSupplierDto } from './dto/create-supplier.dto.js';
import { QuerySuppliersDto } from './dto/query-suppliers.dto.js';
import { UpdateSupplierDto } from './dto/update-supplier.dto.js';

import ExcelJS from 'exceljs';
import { DocumentsService } from '../documents/documents.service.js';
import { ReviewSupplierDocumentDto } from './dto/review-supplier-document.dto.js';

@Injectable()
export class SuppliersService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly documentsService: DocumentsService,
    ) {}

    // -----------------------------------------
    // 1. Get Active Supplier Categories
    // -----------------------------------------
    async findAllCategories() {
        const categories =
            await this.prisma.supplierCategory.findMany({
                where: {
                    isActive: true,
                },
                orderBy: [
                    { sortOrder: 'asc' },
                    { name: 'asc' },
                ],
                select: {
                    id: true,
                    name: true,
                    description: true,
                },
            });

        return {
            categories,
        };
    }

    // -----------------------------------------
    // 2. Create Supplier
    // -----------------------------------------
    async create(
        organizationId: string,
        dto: CreateSupplierDto,
    ) {
        const name = dto.name.trim();
        const description = dto.description.trim();
        const address = dto.address.trim();

        if (!name || !description || !address) {
            throw new BadRequestException(
                'Name, description, and address are required',
            );
        }

        // Validate global category
        const category =
            await this.prisma.supplierCategory.findFirst({
                where: {
                    id: dto.categoryId,
                    isActive: true,
                },
                select: {
                    id: true,
                    name: true,
                },
            });

        if (!category) {
            throw new BadRequestException(
                'Supplier category does not exist or is inactive',
            );
        }

        // Generate code and create supplier atomically
        const supplier = await this.prisma.$transaction(
            async (tx) => {
                const counter =
                    await tx.supplierCodeCounter.upsert({
                        where: {
                            organizationId,
                        },
                        create: {
                            organizationId,
                            currentValue: 1,
                        },
                        update: {
                            currentValue: {
                                increment: 1,
                            },
                        },
                        select: {
                            currentValue: true,
                        },
                    });

                const supplierCode =
                    `SUP-${String(counter.currentValue).padStart(6, '0')}`;

                return tx.supplier.create({
                    data: {
                        supplierCode,
                        name,
                        description,
                        address,
                        email: dto.email?.trim().toLowerCase(),
                        phone: dto.phone?.trim(),
                        country: dto.country?.trim(),
                        organizationId,
                        categoryId: category.id,
                    },
                    select: {
                        id: true,
                        supplierCode: true,
                        name: true,
                        description: true,
                        email: true,
                        phone: true,
                        address: true,
                        country: true,
                        esgDataStatus: true,
                        category: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                        createdAt: true,
                    },
                });
            },
        );

        return {
            message: 'Supplier created successfully',
            supplier,
        };
    }

    // -----------------------------------------
    // 3. Get All Suppliers
    // -----------------------------------------
    async findAll(
        organizationId: string,
        query: QuerySuppliersDto,
    ) {
        const {
            page = 1,
            limit = 10,
            search,
            categoryId,
            esgDataStatus,
        } = query;

        const skip = (page - 1) * limit;

        const normalizedSearch = search?.trim();

        const where = {
            organizationId,
            deletedAt: null,

            ...(normalizedSearch && {
                OR: [
                    {
                        name: {
                            contains: normalizedSearch,
                            mode: 'insensitive' as const,
                        },
                    },
                    {
                        supplierCode: {
                            contains: normalizedSearch,
                            mode: 'insensitive' as const,
                        },
                    },
                ],
            }),

            ...(categoryId && {
                categoryId,
            }),

            ...(esgDataStatus && {
                esgDataStatus,
            }),
        };

        const [suppliers, total] =
            await this.prisma.$transaction([
                this.prisma.supplier.findMany({
                    where,
                    skip,
                    take: limit,

                    orderBy: {
                        createdAt: 'desc',
                    },

                    select: {
                        id: true,
                        supplierCode: true,
                        name: true,
                        description: true,
                        email: true,
                        phone: true,
                        address: true,
                        country: true,
                        esgDataStatus: true,

                        category: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },

                        createdAt: true,
                        updatedAt: true,
                    },
                }),

                this.prisma.supplier.count({
                    where,
                }),
            ]);

        return {
            suppliers,

            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    }


    // -----------------------------------------
    // 4. Get Supplier Details
    // -----------------------------------------
    async findOne(
        supplierId: string,
        organizationId: string,
    ) {
        const supplier =
            await this.prisma.supplier.findFirst({
                where: {
                    id: supplierId,
                    organizationId,
                    deletedAt: null,
                },
                select: {
                    id: true,
                    supplierCode: true,
                    name: true,
                    description: true,

                    email: true,
                    phone: true,
                    address: true,
                    country: true,

                    esgDataStatus: true,

                    category: {
                        select: {
                            id: true,
                            name: true,
                            description: true,
                        },
                    },

                    createdAt: true,
                    updatedAt: true,
                },
            });

        if (!supplier) {
            throw new NotFoundException(
                'Supplier not found',
            );
        }

        return {
            supplier,
        };
    }

    async update(
        supplierId: string,
        organizationId: string,
        dto: UpdateSupplierDto,
        ) {
        if (Object.keys(dto).length === 0) {
            throw new BadRequestException(
            'At least one field must be provided',
            );
        }

        const existingSupplier = await this.prisma.supplier.findFirst({
            where: {
            id: supplierId,
            organizationId,
            deletedAt: null,
            },
            select: {
            id: true,
            },
        });

        if (!existingSupplier) {
            throw new NotFoundException('Supplier not found');
        }

        if (dto.categoryId !== undefined) {
            const category = await this.prisma.supplierCategory.findFirst({
            where: {
                id: dto.categoryId,
                isActive: true,
            },
            });

            if (!category) {
            throw new BadRequestException(
                'Invalid or inactive supplier category',
            );
            }
        }

        const updateData: {
            name?: string;
            description?: string;
            categoryId?: string;
            address?: string;
            email?: string | null;
            phone?: string | null;
            country?: string | null;
        } = {};

        if (dto.name !== undefined) {
            updateData.name = dto.name.trim();
        }

        if (dto.description !== undefined) {
            updateData.description = dto.description.trim();
        }

        if (dto.categoryId !== undefined) {
            updateData.categoryId = dto.categoryId;
        }

        if (dto.address !== undefined) {
            updateData.address = dto.address.trim();
        }

        if (dto.email !== undefined) {
            updateData.email = dto.email?.trim() || null;
        }

        if (dto.phone !== undefined) {
            updateData.phone = dto.phone?.trim() || null;
        }

        if (dto.country !== undefined) {
            updateData.country = dto.country?.trim() || null;
        }

        const supplier = await this.prisma.supplier.update({
            where: {
            id: supplierId,
            },
            data: updateData,
            select: {
            id: true,
            supplierCode: true,
            name: true,
            description: true,
            email: true,
            phone: true,
            address: true,
            country: true,
            esgDataStatus: true,
            category: {
                select: {
                id: true,
                name: true,
                },
            },
            createdAt: true,
            updatedAt: true,
            },
        });

        return {
            message: 'Supplier updated successfully',
            supplier,
        };
    }

    async remove(supplierId: string, organizationId: string) {
        const result = await this.prisma.supplier.updateMany({
            where: {
            id: supplierId,
            organizationId,
            deletedAt: null,
            },
            data: {
            deletedAt: new Date(),
            },
        });

        if (result.count === 0) {
            throw new NotFoundException('Supplier not found');
        }

        return {
            message: 'Supplier deleted successfully',
        };
    }

    async exportToExcel(
        organizationId: string,
        query: QuerySuppliersDto,
    ): Promise<Buffer> {
        const {
            search,
            categoryId,
            esgDataStatus,
        } = query;

        const normalizedSearch = search?.trim();

        const suppliers = await this.prisma.supplier.findMany({
            where: {
                organizationId,
                deletedAt: null,

                ...(normalizedSearch && {
                    OR: [
                        {
                            name: {
                                contains: normalizedSearch,
                                mode: 'insensitive',
                            },
                        },
                        {
                            supplierCode: {
                                contains: normalizedSearch,
                                mode: 'insensitive',
                            },
                        },
                    ],
                }),

                ...(categoryId && { categoryId }),
                ...(esgDataStatus && { esgDataStatus }),
            },

            orderBy: {
                createdAt: 'desc',
            },

            select: {
                supplierCode: true,
                name: true,
                description: true,
                email: true,
                phone: true,
                address: true,
                country: true,
                esgDataStatus: true,
                category: {
                    select: {
                        name: true,
                    },
                },
                createdAt: true,
            },
        });

        const workbook = new ExcelJS.Workbook();

        workbook.creator = 'SUSTINA';
        workbook.created = new Date();

        const worksheet = workbook.addWorksheet('Suppliers');

        worksheet.columns = [
            { header: 'Supplier ID', key: 'supplierCode', width: 18 },
            { header: 'Supplier Name', key: 'name', width: 30 },
            { header: 'Category', key: 'category', width: 28 },
            { header: 'Description', key: 'description', width: 45 },
            { header: 'Email', key: 'email', width: 30 },
            { header: 'Phone', key: 'phone', width: 20 },
            { header: 'Address', key: 'address', width: 40 },
            { header: 'Country', key: 'country', width: 20 },
            { header: 'ESG Data Status', key: 'esgDataStatus', width: 25 },
            { header: 'Created At', key: 'createdAt', width: 22 },
        ];

        for (const supplier of suppliers) {
            worksheet.addRow({
                supplierCode: supplier.supplierCode,
                name: supplier.name,
                category: supplier.category.name,
                description: supplier.description,
                email: supplier.email ?? '',
                phone: supplier.phone ?? '',
                address: supplier.address,
                country: supplier.country ?? '',
                esgDataStatus: supplier.esgDataStatus,
                createdAt: supplier.createdAt.toISOString(),
            });
        }

        worksheet.getRow(1).font = {
            bold: true,
        };

        worksheet.autoFilter = {
            from: 'A1',
            to: 'J1',
        };

        worksheet.views = [
            { state: 'frozen', ySplit: 1 },
        ];

        const buffer = await workbook.xlsx.writeBuffer();

        return Buffer.from(buffer);
    }

    // -----------------------------------------
    // Upload Supplier Document
    // -----------------------------------------
    async uploadSupplierDocument(
        supplierId: string,
        organizationId: string,
        uploadedById: string,
        file: Express.Multer.File,
    ) {
        // 1. Ensure supplier belongs to the current organization.
        const supplier = await this.prisma.supplier.findFirst({
        where: {
            id: supplierId,
            organizationId,
            deletedAt: null,
        },
        select: {
            id: true,
        },
        });

        if (!supplier) {
        throw new NotFoundException('Supplier not found');
        }

        // 2. Validate, scan, and upload the file to Cloudinary.
        const uploadedDocument =
        await this.documentsService.uploadSupplierDocument(file);

        try {
        // 3. Save document metadata and update supplier status atomically.
        const document = await this.prisma.$transaction(async (tx) => {
            const createdDocument = await tx.supplierDocument.create({
            data: {
                supplierId,
                organizationId,
                uploadedById,
                originalFileName: uploadedDocument.originalFileName,
                mimeType: uploadedDocument.mimeType,
                sizeBytes: uploadedDocument.sizeBytes,
                cloudinaryPublicId: uploadedDocument.cloudinaryPublicId,
                secureUrl: uploadedDocument.secureUrl,
                sha256: uploadedDocument.sha256,
                scanStatus: uploadedDocument.scanStatus,
                reviewStatus: 'PENDING',
            },
            select: {
                id: true,
                originalFileName: true,
                mimeType: true,
                sizeBytes: true,
                scanStatus: true,
                reviewStatus: true,
                createdAt: true,
            },
            });

            await tx.supplier.update({
            where: { id: supplierId },
            data: {
                esgDataStatus: 'NEEDS_REVIEW',
            },
            });

            return createdDocument;
        });

        return {
            message: 'Supplier document uploaded successfully',
            document,
        };
        } catch (error) {
        // 4. Avoid leaving an orphaned file in Cloudinary.
        try {
            await this.documentsService.deleteEvidenceDocument(
            uploadedDocument.cloudinaryPublicId,
            );
        } catch {
            // Preserve the original database error.
        }

        throw error;
        }
    }

    async findSupplierDocuments(
        supplierId: string,
        organizationId: string,
    ) {
        const supplier = await this.prisma.supplier.findFirst({
        where: {
            id: supplierId,
            organizationId,
            deletedAt: null,
        },
        select: { id: true },
        });

        if (!supplier) {
        throw new NotFoundException('Supplier not found');
        }

        const documents = await this.prisma.supplierDocument.findMany({
        where: {
            supplierId,
            organizationId,
        },
        orderBy: { createdAt: 'desc' },
        select: {
            id: true,
            originalFileName: true,
            mimeType: true,
            sizeBytes: true,
            scanStatus: true,
            reviewStatus: true,
            reviewNotes: true,
            reviewedAt: true,
            createdAt: true,
            uploadedBy: {
            select: {
                id: true,
                email: true,
            },
            },
            reviewedBy: {
            select: {
                id: true,
                email: true,
            },
            },
        },
        });

        return { documents };
    }

    async getSupplierDocumentAccess(
        documentId: string,
        organizationId: string,
        mode: 'view' | 'download',
    ) {
        const document = await this.prisma.supplierDocument.findFirst({
        where: {
            id: documentId,
            organizationId,
            supplier: {
            deletedAt: null,
            },
        },
        select: {
            cloudinaryPublicId: true,
            originalFileName: true,
            scanStatus: true,
        },
        });

        if (!document) {
        throw new NotFoundException('Supplier document not found');
        }

        if (document.scanStatus !== 'CLEAN') {
        throw new BadRequestException(
            'Document is not available because it has not passed malware scanning',
        );
        }

        return this.documentsService.generateEvidenceDocumentUrl(
        document.cloudinaryPublicId,
        document.originalFileName,
        mode,
        );
    }

    async reviewSupplierDocument(
        supplierId: string,
        documentId: string,
        organizationId: string,
        reviewedById: string,
        dto: ReviewSupplierDocumentDto,
    ) {
        const reviewNotes = dto.reviewNotes?.trim() || null;

        if (dto.reviewStatus === 'REJECTED' && !reviewNotes) {
        throw new BadRequestException(
            'Review notes are required when rejecting a document',
        );
        }

        return this.prisma.$transaction(async (tx) => {
        const document = await tx.supplierDocument.findFirst({
            where: {
            id: documentId,
            supplierId,
            organizationId,
            supplier: {
                deletedAt: null,
            },
            },
            select: { id: true },
        });

        if (!document) {
            throw new NotFoundException('Supplier document not found');
        }

        const updatedDocument = await tx.supplierDocument.update({
            where: { id: documentId },
            data: {
            reviewStatus: dto.reviewStatus,
            reviewNotes,
            reviewedById,
            reviewedAt: new Date(),
            },
            select: {
            id: true,
            originalFileName: true,
            reviewStatus: true,
            reviewNotes: true,
            reviewedAt: true,
            },
        });

        const documentsCount = await tx.supplierDocument.count({
            where: {
            supplierId,
            organizationId,
            },
        });

        const unapprovedCount = await tx.supplierDocument.count({
            where: {
            supplierId,
            organizationId,
            reviewStatus: { not: 'APPROVED' },
            },
        });

        const esgDataStatus =
            documentsCount > 0 && unapprovedCount === 0
            ? 'COMPLETED_AND_APPROVED'
            : 'NEEDS_REVIEW';

        await tx.supplier.update({
            where: { id: supplierId },
            data: { esgDataStatus },
        });

        return {
            message: 'Supplier document review completed successfully',
            document: updatedDocument,
            supplierESGDataStatus: esgDataStatus,
        };
        });
    }
}
