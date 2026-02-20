# Polyclinique Dukire Tubane - Backend API

A comprehensive NestJS backend for the Polyclinique Dukire Tubane healthcare platform.

## Tech Stack

- **Framework**: NestJS 10.x
- **Database**: PostgreSQL 16 with TypeORM
- **Cache**: Redis 7
- **File Storage**: Cloudinary (images, videos, documents)
- **Authentication**: JWT with Passport
- **2FA**: TOTP (Google Authenticator compatible)
- **Real-time**: WebSocket (Socket.io)
- **Documentation**: Swagger/OpenAPI
- **Containerization**: Docker & Docker Compose

## Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose (for PostgreSQL & Redis)
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start PostgreSQL and Redis (Docker)
docker-compose up -d postgres redis

# Seed default admin user (automatically creates database if not exists)
npm run seed

# Start development server (automatically creates database if not exists)
npm run start:dev
```

### Automatic Database Creation

The backend automatically creates the PostgreSQL database if it doesn't exist. This happens:
- Before `npm run start` or `npm run start:dev`
- Before `npm run seed`
- Or manually with `npm run db:init`

No need to create the database manually!

### Default Admin Credentials

- **Email**: admin@dukiretubane.bi
- **Password**: admin123

## API Documentation

Once the server is running, access Swagger documentation at:
- http://localhost:3000/api/docs

## Project Structure

```
src/
├── common/                    # Shared utilities
│   ├── decorators/            # Custom decorators (@Public, @Permissions, etc.)
│   ├── filters/               # Exception filters
│   ├── guards/                # Auth & permission guards
│   ├── interceptors/          # Response/logging interceptors
│   └── utils/                 # Helper functions
├── config/                    # Configuration modules
├── database/                  # TypeORM config & migrations
├── modules/                   # Feature modules
│   ├── auth/                  # Authentication (JWT, 2FA, password reset)
│   ├── users/                 # Admin users management
│   ├── doctors/               # Medical staff
│   ├── services/              # Medical services
│   ├── departments/           # Departments
│   ├── appointments/          # Appointment requests
│   ├── news/                  # News & announcements
│   ├── partners/              # Partners & applications
│   ├── testimonials/          # Patient testimonials
│   ├── gallery/               # Image gallery
│   ├── faq/                   # FAQ management
│   ├── contact/               # Contact & newsletter
│   ├── settings/              # Platform settings
│   ├── notifications/         # Real-time notifications
│   └── audit/                 # Activity logs
└── shared/                    # Shared DTOs, entities & services
```

## Available Scripts

```bash
# Development
npm run start:dev       # Start with hot reload
npm run start:debug     # Start with debugging

# Production
npm run build          # Build for production
npm run start:prod     # Start production server

# Database
npm run db:init                                  # Initialize database (auto-create if not exists)
npm run migration:generate -- -n MigrationName  # Generate migration
npm run migration:run                            # Run migrations
npm run migration:revert                         # Revert last migration
npm run seed                                     # Seed default data (auto-creates db)

# Testing
npm run test           # Run unit tests
npm run test:e2e       # Run e2e tests
npm run test:cov       # Run tests with coverage

# Code Quality
npm run lint           # Lint code
npm run format         # Format code
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/2fa/setup` - Setup 2FA
- `POST /api/auth/2fa/verify` - Verify 2FA
- `POST /api/auth/password/forgot` - Request password reset
- `POST /api/auth/password/reset` - Reset password

### Public Content
- `GET /api/departments` - List departments
- `GET /api/services` - List services
- `GET /api/staff` - List doctors
- `GET /api/news` - List news articles
- `GET /api/partners` - List partners
- `GET /api/testimonials` - List testimonials
- `GET /api/gallery` - List gallery items
- `GET /api/faq` - List FAQs

### Admin Management (Protected)
All admin endpoints are under `/api/admin/*` and require authentication.

### File Uploads (Cloudinary)
- `POST /api/admin/uploads/image` - Upload single image
- `POST /api/admin/uploads/images` - Upload multiple images (max 10)
- `POST /api/admin/uploads/video` - Upload video
- `POST /api/admin/uploads/document` - Upload document (PDF, DOC, XLS)
- `POST /api/admin/uploads/file` - Upload any supported file (auto-detect type)
- `POST /api/admin/uploads/avatar` - Upload user avatar with auto-crop
- `DELETE /api/admin/uploads` - Delete file by public ID
- `DELETE /api/admin/uploads/bulk` - Delete multiple files
- `POST /api/admin/uploads/url` - Generate URL with transformations
- `GET /api/admin/uploads/folders` - List available folders
- `GET /api/admin/uploads/resources` - List resources in folder

## File Upload System

The backend uses Cloudinary for centralized file storage with automatic organization.

### Features
- **Centralized service**: All uploads go through a single, reusable service
- **Multiple file types**: Images, videos, and documents
- **Automatic organization**: Files organized in dedicated project folder
- **Transformation presets**: Ready-to-use presets (thumbnail, avatar, card, banner)
- **URL generation**: Dynamic URLs with transformations
- **Validation**: File type and size validation per resource type

### Upload Folders
Files are automatically organized into folders:
- `avatars` - User profile pictures
- `doctors` - Doctor/staff photos
- `gallery` - Image gallery
- `news` - News article images
- `partners` - Partner logos
- `services` - Service images
- `departments` - Department images
- `testimonials` - Testimonial photos
- `documents` - PDF and office documents

### File Size Limits
- **Images**: 10MB max (JPEG, PNG, GIF, WebP, SVG)
- **Videos**: 100MB max (MP4, WebM, QuickTime, AVI)
- **Documents**: 20MB max (PDF, DOC, DOCX, XLS, XLSX, TXT)

### Transformation Presets
```typescript
// Available presets
'thumbnail' - 150x150, face-centered crop
'avatar'    - 200x200, circular crop
'card'      - 400x300, fill crop
'banner'    - 1200x400, fill crop
'fullSize'  - Best quality, auto format
'optimized' - Auto quality and format
```

## Environment Variables

See `.env.example` for all available configuration options.

## Security Features

- JWT authentication with refresh tokens
- Two-factor authentication (TOTP)
- Rate limiting on all endpoints
- Password hashing with bcrypt (12 rounds)
- Input validation with class-validator
- SQL injection prevention (TypeORM)
- CORS configuration
- Helmet security headers
- Audit logging

## WebSocket Events

Connect to `/notifications` namespace with JWT token for real-time notifications.

### Events
- `notification` - New notification received
- `unread_count` - Updated unread notification count
- `mark_read` - Mark notification as read (client to server)
- `mark_all_read` - Mark all as read (client to server)

## Docker

```bash
# Start all services (including API)
docker-compose --profile production up -d

# Start only database & cache
docker-compose up -d postgres redis

# View logs
docker-compose logs -f api
```

## License

UNLICENSED - Proprietary

## Author

Polyclinique Dukire Tubane
