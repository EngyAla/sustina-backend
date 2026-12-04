# SUSTINA ESG 🌱
### AI-Powered ESG Management & Digital Twin Platform

## 1. About SUSTINA

**SUSTINA** is an AI-powered ESG (Environmental, Social, and Governance) management platform designed to help medium and large companies, particularly industrial and export-oriented businesses in Egypt, measure, monitor, analyze, and improve their sustainability performance.

The idea behind SUSTINA goes beyond traditional ESG reporting.

Instead of simply collecting sustainability data and generating reports, SUSTINA acts as a **digital mirror of an organization's sustainability performance**, providing a clearer picture of its actual environmental, social, and governance impact.

The platform transforms scattered organizational data into structured ESG insights through AI-powered document processing, standardized indicators, performance scoring, risk assessment, and intelligent recommendations.

SUSTINA aims to make ESG management more accessible, data-driven, and actionable while helping Egyptian companies align with international sustainability standards and regulatory requirements.

### Our Vision

To transform sustainability from a reporting obligation into a continuous, measurable, and data-driven business practice.

---

## 2. The Problem

Many companies face significant challenges when managing their ESG performance:

- ESG data is scattered across multiple departments and documents.
- Collecting and organizing sustainability information is time-consuming.
- Companies struggle to calculate accurate environmental and social indicators.
- Understanding and complying with international ESG standards can be complicated.
- Traditional reporting tools focus heavily on documentation rather than actionable insights.
- Industrial and export-oriented companies need better visibility into their environmental impact and carbon emissions.

SUSTINA addresses these challenges through a centralized, intelligent ESG management system.

---

## 3. Key Features

### 3.1. ESG Data Management

A centralized system for managing organizational sustainability data.

- Structured ESG data collection.
- ESG indicators categorized into Environmental, Social, and Governance.
- Data entries with different reporting frequencies.
- Data item management.
- Data validation and submission workflows.
- Organization-level data management.

### 3.2. AI-Powered Document Processing

AI-assisted processing of sustainability-related documents.

The platform's vision includes:

- Extracting relevant ESG information from uploaded documents.
- Processing Arabic and English documents.
- Classifying extracted information into ESG categories.
- Transforming unstructured documents into structured sustainability data.
- Reducing manual data entry.

### 3.3. ESG Standards & Compliance

Supporting standardized ESG reporting and assessment.

The platform's research and design consider:

- Global Reporting Initiative (GRI).
- GRI 1: Foundation.
- GRI 2: General Disclosures.
- GRI 3: Material Topics.
- Sustainability Accounting Standards Board (SASB).
- Carbon Border Adjustment Mechanism (CBAM).

The objective is to help companies understand relevant disclosure requirements and organize their data accordingly.

### 3.4. ESG Performance & Analytics

The planned analytics capabilities include:

- ESG indicators and performance scoring.
- Environmental, Social, and Governance assessments.
- Risk and impact identification.
- Performance monitoring.
- Interactive dashboards.
- Historical performance analysis.

### 3.5. AI-Powered Recommendations

SUSTINA aims to provide intelligent recommendations based on organizational ESG data.

These recommendations can help companies:

- Identify sustainability gaps.
- Understand potential ESG risks.
- Improve environmental performance.
- Optimize resource consumption.
- Make more informed sustainability decisions.

### 3.6. ESG Digital Twin

The Digital Twin concept is one of SUSTINA's core differentiators.

It aims to provide organizations with a digital representation of their sustainability performance, allowing them to understand their current position and explore potential improvements through data-driven simulations.

### 3.7. Reports & Exporting

The planned reporting system includes:

- ESG performance reports.
- Sustainability indicators and summaries.
- PDF exports.
- Excel exports.
- Word exports.

---

## 4. System Architecture

SUSTINA follows a modular backend architecture designed for scalability, maintainability, and secure multi-organization data management.

### Backend Architecture

- Modular architecture using NestJS.
- Feature-based module organization.
- Shared-schema multi-tenancy.
- Organization-level data isolation using `organizationId`.
- Role-based access control (RBAC).
- DTO-based request validation.
- Centralized authentication and authorization.

### Multi-Tenancy

SUSTINA uses a shared database schema for multiple organizations.

Each organization has its own data, and organization-related records are associated with an `organizationId`.

This approach allows multiple companies to use the same platform while maintaining logical separation between their data.

---

## 5. Technology Stack

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| NestJS 12 | Backend framework |
| TypeScript | Programming language |
| Prisma ORM 7.10 | Database access and migrations |
| PostgreSQL | Relational database |
| Passport.js | Authentication strategies |
| JWT | Access token authentication |
| bcrypt | Password hashing |
| class-validator | DTO validation |
| class-transformer | Request transformation |
| Helmet | HTTP security headers |
| cookie-parser | Cookie handling |

### Database & Infrastructure

| Technology | Purpose |
|---|---|
| Neon PostgreSQL | Managed production database |
| AWS EC2 | Backend hosting |
| Nginx | Reverse proxy |
| Cloudinary | File storage |
| ClamAV | Uploaded file scanning |

### Integrations

| Technology | Purpose |
|---|---|
| Nodemailer | Email delivery |
| Brevo | Email delivery service integration |
| Postman | API testing and documentation |

### Development Tools

- Git & GitHub
- VS Code
- Postman
- Prisma CLI

---

## 6. Backend Implementation

The backend is built with NestJS using a modular architecture.

### 6.1. Authentication & Authorization

The authentication system includes:

- User registration.
- Login.
- JWT-based authentication.
- Access tokens with a 15-minute expiration.
- Refresh token management.
- Refresh token rotation/revocation workflow.
- Secure refresh token storage using HTTP-only cookies.
- Logout functionality.
- Password hashing using bcrypt.
- Password reset using OTP verification.

**OTP Security:**
- Six-digit OTP.
- Ten-minute expiration.
- Maximum of five verification attempts.

### 6.2. Organization Management

Organizations are the primary entities within the multi-tenant system.

Implemented registration workflow:

1. An organization submits its registration information.
2. A verification document is uploaded.
3. The backend validates the submitted information.
4. The registration request receives a unique reference number.
5. The organization and its administrator are created with a pending approval status.
6. A SUPER_ADMIN can review and approve the registration.

**Organization verification:**
- PDF-only verification documents.
- Maximum file size: 25 MB.
- Cloudinary storage.
- ClamAV malware scanning.
- Pending approval workflow.

### 6.3. Employee Management

The employee management module supports organization-level employee administration.

Implemented operations include:

- Create employee.
- Retrieve organization employees.
- Update employee information.
- Activate employee.
- Deactivate employee.
- Resend invitation emails.
- Assign employee permissions.

Employee permissions are represented by:

- `VIEW`
- `DATA_ENTRY`
- `FILE_UPLOAD`
- `EDIT`
- `DELETE`

### 6.4. Data Management

The first phase of the Data Management module has been implemented.

It includes:

- ESG Data Items.
- ESG Data Entries.
- Data Management.
- Data-related permissions.
- Validation and submission workflows.

Supported ESG categories:

- `ENVIRONMENTAL`
- `SOCIAL`
- `GOVERNANCE`

Supported data frequencies:

- `MONTHLY`
- `QUARTERLY`
- `ANNUAL`

Data entry statuses:

- `DRAFT`
- `SUBMITTED`

### 6.5. Security & Validation

Security measures implemented in the backend include:

- Helmet security middleware.
- Global ValidationPipe.
- DTO validation.
- Whitelist validation.
- Rejection of non-whitelisted properties.
- Automatic request transformation.
- JWT authentication.
- Permission-based authorization.
- Password hashing.
- Refresh token revocation.
- Uploaded document validation and scanning.

---

## 7. Database Design

SUSTINA uses PostgreSQL through Neon as its production database.

Prisma ORM is used for database modeling, migrations, and database queries.

### Database Architecture

- PostgreSQL relational database.
- Shared-schema multi-tenancy.
- Organization-level data ownership.
- UUID-based identifiers.
- Foreign key relationships.
- Prisma migrations.
- Generated Prisma Client.

### Prisma Configuration

The project uses Prisma 7 with a dedicated configuration file:

`prisma7.config.ts`

The database connection configuration uses environment variables, including:

- `DATABASE_URL`
- `DIRECT_URL`

The generated Prisma Client is located at:

`src/generated/prisma`

### Migrations

Database migrations are maintained through Prisma Migrate.

The production database has successfully applied seven migrations, and the schema was confirmed up to date during the deployment process.

---

## 8. API Configuration

The backend uses a global API prefix:

`/api`

The application configuration includes:

- Global request validation.
- Helmet.
- Cookie parser.
- CORS configuration.
- Environment-based frontend URL.

The CORS configuration uses:

`FRONTEND_URL`

With a development fallback:

`http://localhost:5173`

### API Testing

Postman is used to test backend endpoints and validate feature workflows.

The development workflow follows:

1. Implement a feature.
2. Test its endpoints using Postman.
3. Verify successful and unsuccessful scenarios.
4. Fix any issues.
5. Commit and push the changes to GitHub.
6. Move to the next feature.

API documentation and Postman examples are maintained separately from application source code.

---

## 9. File Storage & Email Services

### Cloudinary

Cloudinary is integrated for storing uploaded organization verification documents.

The verification document folder is:

`sustina/organization-verification`

### ClamAV

ClamAV is used to scan uploaded files for potential malware before accepting them into the system.

### Email Delivery

Nodemailer is used for email functionality, including employee invitation workflows.

Brevo is considered as an email delivery provider.

---

## 10. Deployment & Infrastructure

The backend is deployed on AWS EC2 and connected to a Neon PostgreSQL production database.

### Infrastructure

| Component | Technology |
|---|---|
| Cloud Server | AWS EC2 |
| Operating System | Ubuntu |
| Application Runtime | Node.js 24 |
| Process Management | systemd |
| Reverse Proxy | Nginx |
| Database | Neon PostgreSQL |
| ORM | Prisma 7 |
| File Storage | Cloudinary |
| File Scanning | ClamAV |

### Deployment Configuration

The backend runs as a systemd service:

`sustina-api.service`

Nginx is configured as a reverse proxy to forward incoming HTTP requests to the backend application.

The deployment includes:

- Production environment variables.
- Node.js runtime configuration.
- Prisma Client generation.
- Database migration management.
- Application process management.
- Nginx configuration.

---

## 11. Repository Structure

The backend follows a modular NestJS project structure.

```text
sustina-backend/
│
├── prisma/
│   └── migrations/
│
├── src/
│   ├── generated/
│   │   └── prisma/
│   │
│   ├── auth/
│   │
│   ├── organizations/
│   │
│   ├── employees/
│   │
│   ├── documents/
│   │
│   ├── data-management/
│   │
│   ├── data-items/
│   │
│   ├── data-entries/
│   │
│   ├── common/
│   │
│   ├── app.module.ts
│   └── main.ts
│
├── docs/
│
├── prisma7.config.ts
├── package.json
├── package-lock.json
└── README.md
```

*Note: This is a high-level representation of the project structure. Individual module files and additional folders may vary.*

---

## 12. Environment Variables

Create a `.env` file in the project root.

The following variables represent the main configuration areas:

```env
# Application
NODE_ENV=
PORT=
FRONTEND_URL=

# Database
DATABASE_URL=
DIRECT_URL=

# Authentication
JWT_SECRET=
JWT_REFRESH_SECRET=

# Cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Email
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
```

Additional variables may be required depending on the enabled integrations and authentication configuration.

**Important:**
- Never commit `.env` files.
- Never expose production credentials.
- Use secure secrets in production.
- Keep environment-specific configuration outside the source code.

---

## 13. Getting Started

### Prerequisites

Make sure you have installed:

- Node.js 24 or compatible project runtime.
- npm.
- PostgreSQL database or Neon account.
- Git.

### 1. Clone the Repository

```bash
git clone <REPOSITORY_URL>
cd sustina-backend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create your `.env` file and configure the required database, authentication, email, and storage credentials.

### 4. Generate Prisma Client

```bash
npx prisma generate
```

### 5. Apply Database Migrations

For local development:

```bash
npx prisma migrate dev
```

For production:

```bash
npx prisma migrate deploy
```

### 6. Start the Development Server

```bash
npm run start:dev
```

The API will be available at:

```text
http://localhost:3000/api
```

---

## 14. Development Workflow

SUSTINA follows a feature-based development approach.

Each feature is implemented and tested independently before moving to the next one.

The workflow:

```text
Feature Planning
       ↓
Backend Implementation
       ↓
Postman Testing
       ↓
Validation & Bug Fixes
       ↓
Git Commit & Push
       ↓
Next Feature
```

This approach helps maintain code quality, reduce integration issues, and make the development process easier to track.

---

## 15. Current Development Status

SUSTINA is under active development.

The following table distinguishes implemented backend functionality from broader platform capabilities.

| Component | Status |
|---|---|
| NestJS Backend Setup | Implemented |
| PostgreSQL Integration | Implemented |
| Prisma ORM Integration | Implemented |
| Database Migrations | Implemented |
| Multi-Tenant Foundation | Implemented |
| Authentication | Implemented |
| JWT & Refresh Tokens | Implemented |
| Password Reset & OTP | Implemented |
| Organization Registration | Implemented |
| Organization Verification Workflow | Implemented |
| Employee Management | Implemented |
| Employee Permissions | Implemented |
| Data Management - Phase 1 | Implemented |
| Cloudinary Integration | Implemented |
| ClamAV Integration | Implemented |
| AWS EC2 Deployment | Implemented |
| Nginx Configuration | Implemented |
| AI Document Processing | Planned / Under Development |
| ESG Analytics & Dashboards | Planned |
| AI Recommendations | Planned |
| Digital Twin Simulations | Planned |
| Advanced ESG Reporting | Planned |
| PDF / Excel / Word Export | Planned |

---

## 16. Future Improvements

Future development will focus on expanding SUSTINA into a comprehensive ESG intelligence platform.

Potential improvements include:

- Advanced AI-powered ESG document extraction.
- Automated ESG data classification.
- Full GRI and SASB indicator mapping.
- Scope 1, Scope 2, and Scope 3 emissions management.
- Carbon footprint calculations.
- CBAM-related data management.
- Advanced ESG scoring and analytics.
- AI-powered sustainability recommendations.
- Interactive dashboards.
- Digital Twin simulations.
- Automated report generation.
- Knowledge graph integration.
- Advanced audit logs and organizational activity tracking.

---

## 17. Project Philosophy

SUSTINA is built around one fundamental idea:

**Sustainability should not be just something companies report. It should be something they understand, measure, and continuously improve.**

We believe that better sustainability decisions start with better data, meaningful insights, and intelligent technology.

SUSTINA aims to make that possible.

---

## 18. Project Information

**Project Name:** SUSTINA ESG  
**Category:** ClimateTech / Sustainability Technology  
**Type:** AI-Powered ESG SaaS Platform  
**Primary Market:** Egypt  
**Target Customers:** Medium and Large Enterprises, Industrial Companies, and Export-Oriented Businesses  
**Backend Framework:** NestJS  
**Database:** PostgreSQL  
**ORM:** Prisma

---

*Built with the vision of making sustainability measurable, understandable, and actionable.* 🌱
