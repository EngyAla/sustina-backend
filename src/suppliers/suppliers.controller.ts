import {
    Body,
    Controller,
    Get,
    Post,
    Req,
    Query,
    UseGuards,
    Param,
    ParseUUIDPipe,
    Patch,
    Delete,
    UploadedFile,
    UseInterceptors,
    BadRequestException,
    Res,
} from '@nestjs/common';

import type { Response } from 'express';

import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';

import { SupplierImportService } from './supplier-import.service.js';

import { AuthGuard } from '@nestjs/passport';

import { OrgAdminGuard } from '../employees/guards/org-admin.guard.js';

import { SuppliersService } from './suppliers.service.js';
import { CreateSupplierDto } from './dto/create-supplier.dto.js';
import { QuerySuppliersDto } from './dto/query-suppliers.dto.js';
import { UpdateSupplierDto } from './dto/update-supplier.dto.js';

import { ConfirmSupplierImportDto } from './dto/confirm-supplier-import.dto.js';
import { ReviewSupplierDocumentDto } from './dto/review-supplier-document.dto.js';

interface AuthenticatedRequest {
    user: {
        id: string;
        email: string;
        role: string;
        organizationId: string;
    };
}

@Controller('suppliers')
@UseGuards(AuthGuard('jwt'), OrgAdminGuard)
export class SuppliersController {
    constructor(
        private readonly suppliersService: SuppliersService,
        private readonly supplierImportService: SupplierImportService,
    ) {}

    // GET /api/suppliers/categories
    @Get('categories')
    findAllCategories() {
        return this.suppliersService.findAllCategories();
    }

    // POST /api/suppliers
    @Post()
    create(
        @Req() req: AuthenticatedRequest,
        @Body() dto: CreateSupplierDto,
    ) {
        return this.suppliersService.create(
            req.user.organizationId,
            dto,
        );
    }

    // GET /api/suppliers
    @Get()
    findAll(
        @Req() req: AuthenticatedRequest,
        @Query() query: QuerySuppliersDto,
    ) {
        return this.suppliersService.findAll(
            req.user.organizationId,
            query,
        );
    }

    // GET /api/suppliers/export
    @Get('export')
    async exportToExcel(
        @Req() req: AuthenticatedRequest,
        @Query() query: QuerySuppliersDto,
        @Res() res: Response,
    ) {
        const buffer = await this.suppliersService.exportToExcel(
            req.user.organizationId,
            query,
        );

        res.set({
            'Content-Type':
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition':
                'attachment; filename="suppliers.xlsx"',
            'Content-Length': buffer.length,
        });

        res.end(buffer);
    }

    // GET /api/suppliers/:id
    @Get(':id')
    findOne(
        @Param('id', ParseUUIDPipe) id: string,
        @Req() req: AuthenticatedRequest,
    ) {
        return this.suppliersService.findOne(
            id,
            req.user.organizationId,
        );
    }

    @Patch(':id')
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateSupplierDto,
        @Req() req: AuthenticatedRequest,
    ) {
        return this.suppliersService.update(
            id,
            req.user.organizationId,
            dto,
        );
    }

    @Delete(':id')
        remove(
        @Param('id', ParseUUIDPipe) id: string,
        @Req() req: AuthenticatedRequest,
    ) {
        return this.suppliersService.remove(
            id,
            req.user.organizationId,
        );
    }

    // POST /api/suppliers/import/preview
    @Post('import/preview')
    @UseInterceptors(
        FileInterceptor('file', {
            storage: memoryStorage(),
            limits: {
                fileSize: 10 * 1024 * 1024,
                files: 1,
            },
        }),
    )
    previewImport(
        @UploadedFile() file: Express.Multer.File,
        @Req() req: AuthenticatedRequest,
    ): unknown {
        if (!file) {
            throw new BadRequestException('Excel file is required');
        }

        return this.supplierImportService.preview(
            file,
            req.user.organizationId,
        );
    }

    // POST /api/suppliers/import/confirm
    @Post('import/confirm')
    confirmImport(
        @Req() req: AuthenticatedRequest,
        @Body() dto: ConfirmSupplierImportDto,
    ) {
        return this.supplierImportService.confirmImport(
            req.user.organizationId,
            dto,
        );
    }


    // POST /api/suppliers/:id/documents
    @Post(':id/documents')
    @UseInterceptors(
        FileInterceptor('file', {
            storage: memoryStorage(),
            limits: {
                fileSize: 25 * 1024 * 1024,
                files: 1,
            },
        }),
    )
    uploadDocument(
        @Param('id', ParseUUIDPipe) id: string,
        @UploadedFile() file: Express.Multer.File,
        @Req() req: AuthenticatedRequest,
    ) {
        if (!file) {
            throw new BadRequestException(
                'Supplier document is required',
            );
        }

        return this.suppliersService.uploadSupplierDocument(
            id,
            req.user.organizationId,
            req.user.id,
            file,
        );
    }

    // GET /api/suppliers/:id/documents
    @Get(':id/documents')
    findSupplierDocuments(
        @Param('id', ParseUUIDPipe) id: string,
        @Req() req: AuthenticatedRequest,
    ) {
        return this.suppliersService.findSupplierDocuments(
            id,
            req.user.organizationId,
        );
    }

    // GET /api/suppliers/documents/:documentId/access?mode=view
    @Get('documents/:documentId/access')
    getDocumentAccess(
        @Param('documentId', ParseUUIDPipe) documentId: string,
        @Query('mode') mode: 'view' | 'download',
        @Req() req: AuthenticatedRequest,
    ) {
        if (mode !== 'view' && mode !== 'download') {
            throw new BadRequestException(
                'Mode must be either view or download',
            );
        }

        return this.suppliersService.getSupplierDocumentAccess(
            documentId,
            req.user.organizationId,
            mode,
        );
    }

    // PATCH /api/suppliers/:id/documents/:documentId/review
    @Patch(':id/documents/:documentId/review')
    reviewSupplierDocument(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('documentId', ParseUUIDPipe) documentId: string,
        @Body() dto: ReviewSupplierDocumentDto,
        @Req() req: AuthenticatedRequest,
    ) {
        return this.suppliersService.reviewSupplierDocument(
            id,
            documentId,
            req.user.organizationId,
            req.user.id,
            dto,
        );
    }
}
