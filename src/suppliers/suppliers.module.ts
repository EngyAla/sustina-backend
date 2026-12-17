import { Module } from '@nestjs/common';

import { SuppliersController } from './suppliers.controller.js';
import { SuppliersService } from './suppliers.service.js';

import { OrgAdminGuard } from '../employees/guards/org-admin.guard.js';
import { SupplierImportService } from './supplier-import.service.js';
import { MalwareScannerModule } from '../malware-scanner/malware-scanner.module.js';
import { DocumentsModule } from '../documents/documents.module.js';


@Module({
    imports: [
        MalwareScannerModule,
        DocumentsModule
    ],
    controllers: [SuppliersController],
    providers: [
        SuppliersService,
        SupplierImportService,
        OrgAdminGuard,
    ],
})
export class SuppliersModule {}
