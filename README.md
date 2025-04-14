# 📁 Folder Manager

<div align="center">

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg?cacheSeconds=2592000)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-2.7+-green.svg)
![Angular](https://img.shields.io/badge/Angular-15.0.0-red.svg)

**A modern web application for efficient file & folder management with advanced visualization capabilities**

</div>

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Screenshots](#-screenshots)
- [Technology Stack](#-technology-stack)
- [Setup Instructions](#-setup-instructions)
- [API Documentation](#-api-documentation)
- [File Preview System](#-file-preview-system)
- [Deployment Guide](#-deployment-guide)
- [Performance Optimization](#-performance-optimization)
- [Security Considerations](#-security-considerations)
- [Troubleshooting](#-troubleshooting)
- [Contributing](#-contributing)
- [License](#-license)
- [Contact](#-contact)

## 🔍 Overview

Folder Manager is a comprehensive web application designed to help users manage folders and files efficiently. It provides a modern, intuitive interface with powerful features including folder creation, file uploading, and multiple view options. The application includes an advanced dashboard for seamless file and folder management with browser-like navigation.

## ✨ Features

### Core Features

<table>
  <tr>
    <td>📂 <b>Folder Management</b></td>
    <td>Create, rename, and delete folders with intuitive controls</td>
  </tr>
  <tr>
    <td>📤 <b>File Import</b></td>
    <td>Upload files to specific folders with drag & drop support</td>
  </tr>
  <tr>
    <td>👁️ <b>View Toggle</b></td>
    <td>Switch between grid and list views for better visualization</td>
  </tr>
  <tr>
    <td>📱 <b>Responsive Design</b></td>
    <td>Works seamlessly on various screen sizes and devices</td>
  </tr>
  <tr>
    <td>🔑 <b>User Authentication</b></td>
    <td>Secure login and registration with JWT token-based auth</td>
  </tr>
  <tr>
    <td>👀 <b>File Preview</b></td>
    <td>View files directly in the application without downloading</td>
  </tr>
  <tr>
    <td>🗺️ <b>Geographic Data</b></td>
    <td>Visualize .shp files on interactive maps with Leaflet.js</td>
  </tr>
</table>

### Dashboard Features

#### 🧭 Advanced Navigation
- Breadcrumb navigation for folder hierarchy
- Browser-like back/forward navigation
- Home button for quick access to root directory
- Recent items access on home page

#### 🛠️ File & Folder Operations
- Drag & drop file upload with progress indication
- Folder creation and organization with nested structures
- File/folder renaming and deletion with confirmations
- Custom folder ordering for personalized organization
- Pinned folders for quick access to important content

#### 🔒 Permission System
- User-specific permissions with fine-grained control
- Permission inheritance through folder hierarchy
- Bulk permission management for efficient administration
- Role-based access control with customizable roles

#### 🖼️ File Preview System
- Image preview with zoom and rotation (PNG, JPG, GIF, etc.)
- PDF document viewer with page navigation
- Text file reader with syntax highlighting
- Geographic data visualization for .shp files
- Preview size controls and zoom functionality
- Download option directly from preview screen

## 🖼️ Screenshots

### Dashboard
![Dashboard View](screenshots/1.png)

### User Management
![User Management Interface](screenshots/user-management/2.png)


### User Profile
![Profile View](screenshots/profile/3.png)


*Screenshots are stored in their respective directories: `screenshots/`*

## 🔧 Technology Stack

### Frontend
- **Framework**: Angular 15.0.0
- **UI Components**: Angular Material
- **Styling**: SCSS with custom theming
- **State Management**: NgRx
- **Map Visualization**: Leaflet.js
- **PDF Viewing**: PDF.js
- **HTTP Client**: Angular HttpClient

### Backend
- **Framework**: Spring Boot 2.7+
- **Database**: PostgreSQL (production), H2 (development)
- **Authentication**: JWT with Spring Security
- **File Storage**: Local filesystem with configurable path
- **API Documentation**: SpringDoc OpenAPI
- **Geospatial Processing**: GeoTools

## 🚀 Setup Instructions

### Prerequisites
- Node.js (v14+) and npm (v6+)
- Angular CLI (v15.0.0)
- Java Development Kit (JDK 11+)
- Spring Boot (v2.7+)
- PostgreSQL or compatible database
- Leaflet.js (for map visualization)
- ShpJS or similar library for Shapefile parsing

### Frontend Setup

1. **Clone the repository and navigate to the frontend directory:**
   ```bash
   git clone https://github.com/yourusername/folder-manager.git
   cd folder-manager/FolderManagerFront
   ```

2. **Install dependencies:**
   ```bash
   npm install
   npm install leaflet shpjs pdfjs-dist ngx-image-viewer
   ```

3. **Configure environment variables:**
   ```typescript
   // src/environments/environment.prod.ts
   export const environment = {
     production: true,
     apiUrl: 'your-api-url',
     maxUploadSize: 100000000, // in bytes
     supportedFileTypes: ['*'],
     defaultViewMode: 'grid',
     previewableTypes: {
       image: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'svg'],
       document: ['pdf', 'txt', 'md'],
       geo: ['shp']
     },
     mapConfig: {
       defaultZoom: 5,
       defaultCenter: [0, 0],
       tileProvider: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
     }
   };
   ```

4. **Run the development server:**
   ```bash
   ng serve
   ```

5. **For production build:**
   ```bash
   ng build --configuration production
   ```

### Backend Setup

1. **Navigate to the backend directory:**
   ```bash
   cd ../FolderManagerBack
   ```

2. **Configure the database and application settings in `application.properties`:**
   ```properties
   spring.application.name=FolderManagerBack
   
   # Database Configuration
   spring.datasource.url=jdbc:postgresql://localhost:5433/folder_manager
   spring.datasource.username=your_username
   spring.datasource.password=your_password
   spring.datasource.driver-class-name=org.postgresql.Driver
   spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect
   spring.jpa.hibernate.ddl-auto=update
   
   # File Upload Configuration
   file.upload-dir=/path/to/uploaded_files
   spring.servlet.multipart.max-file-size=-1
   spring.servlet.multipart.max-request-size=-1
   spring.servlet.multipart.enabled=true
   
   # Memory Management for Large Files
   spring.jvm.memory=-Xmx2g
   spring.task.execution.pool.max-size=10
   
   # JWT Configuration
   jwt.secret=your_jwt_secret
   jwt.expiration=86400000
   ```

3. **Add required dependencies to pom.xml:**
   ```xml
   <!-- For SHP file processing -->
   <dependency>
       <groupId>org.geotools</groupId>
       <artifactId>gt-shapefile</artifactId>
       <version>27.0</version>
   </dependency>
   <dependency>
       <groupId>org.geotools</groupId>
       <artifactId>gt-epsg-hsql</artifactId>
       <version>27.0</version>
   </dependency>
   ```

4. **Build the project:**
   ```bash
   ./mvnw clean install
   ```

5. **Run the Spring Boot application:**
   ```bash
   ./mvnw spring-boot:run
   ```

## 📚 API Documentation

### Folder Operations

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/folders` | GET | Retrieve all folders |
| `/api/folders/{id}` | GET | Get folder by ID |
| `/api/folders/{id}/contents` | GET | Get folder contents |
| `/api/folders` | POST | Create a new folder |
| `/api/folders/{id}` | PUT | Update folder |
| `/api/folders/{id}` | DELETE | Delete folder |
| `/api/folders/recent` | GET | Get recent folders |

### File Operations

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/files/upload` | POST | Upload file(s) |
| `/api/files/{id}` | GET | Download file |
| `/api/files/{id}/preview` | GET | Get file preview data |
| `/api/files/{id}/content` | GET | Stream file content |
| `/api/files/{id}` | DELETE | Delete file |
| `/api/files/recent` | GET | Get recent files |

### Geographic File Operations

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/files/{id}/geo` | GET | Get GeoJSON data for Shapefile |
| `/api/files/{id}/geo/metadata` | GET | Get metadata for Shapefile |
| `/api/files/{id}/geo/attributes` | GET | Get attribute data for Shapefile |
| `/api/files/{id}/geo/bounds` | GET | Get bounding box for Shapefile |

### Permission Management

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/permissions/{folderId}` | GET | Get folder permissions |
| `/api/permissions` | POST | Set permissions |
| `/api/permissions` | PUT | Update permissions |
| `/api/permissions/{id}` | DELETE | Remove permission |

## 🖼️ File Preview System

The File Preview system is a core component that allows users to view files directly in the application without downloading them. It supports multiple file types with specialized viewers for each.

### Supported File Types

| Type | Extensions | Features |
|------|------------|----------|
| **Images** | PNG, JPG, JPEG, GIF, BMP, SVG | Zoom, rotate, fullscreen |
| **Documents** | PDF, TXT, MD | Page navigation, search, text selection |
| **Geographic Data** | SHP | Interactive maps, layer control, feature info |

### Geographic Data Visualization

For SHP files, the system provides:
- Interactive map display using Leaflet.js
- Layer controls for multi-layer shapefiles
- Attribute data display with filtering options
- Zoom and pan controls with location search
- Base map selection with multiple providers
- Feature highlighting and selection tools
- Measurement tools for distance and area

## 📦 Deployment Guide

### Frontend Deployment

1. **Build the production version:**
   ```bash
   ng build --configuration production
   ```

2. **Deploy to web server:**
   - For Apache: Copy `dist/folder-manager` to `/var/www/html`
   - For Nginx: Copy `dist/folder-manager` to `/usr/share/nginx/html`

3. **Configure web server:**
   ```nginx
   # Nginx configuration example
   server {
       listen 80;
       server_name your-domain.com;
       root /usr/share/nginx/html;
       
       location / {
           try_files $uri $uri/ /index.html;
       }
       
       location /api {
           proxy_pass http://localhost:8080;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
       }
   }
   ```

### Backend Deployment

1. **Create production JAR:**
   ```bash
   ./mvnw clean package -Pprod
   ```

2. **Run with Java:**
   ```bash
   java -jar target/folder-manager-backend.jar --spring.profiles.active=prod
   ```

3. **Or use Docker:**
   ```bash
   # Build image
   docker build -t folder-manager-backend .
   
   # Run container
   docker run -p 8080:8080 folder-manager-backend
   ```

## ⚡ Performance Optimization

- **Frontend lazy loading** for large folders and components
- **Image compression** for thumbnails and previews
- **Caching strategies** for frequently accessed items
- **Database indexing** for quick searches and retrieval
- **Connection pooling** for efficient database operations
- **Shapefile data caching** for faster GIS operations
- **Pagination** for large datasets and folder contents
- **Virtual scrolling** for handling thousands of items
- **Debouncing and throttling** for search and user inputs

## 🔒 Security Considerations

### Authentication
- JWT token-based authentication with secure storage
- Token refresh mechanism with configurable expiration
- Session management with activity timeout
- Secure password handling with proper hashing

### File Security
- File type validation with MIME type checking
- Size restrictions to prevent DoS attacks
- Optional malware scanning integration
- Secure file storage with access controls
- Preview sanitization for text/HTML content

### Permission System
- Role-based access control with custom roles
- Folder-level permissions with inheritance
- Granular control over user actions
- Comprehensive audit logging

## ❓ Troubleshooting

### Common Issues

#### Navigation Problems
- Clear browser cache and cookies
- Check localStorage quota and browser storage
- Verify API endpoints and CORS configuration
- Inspect network activity for failed requests

#### Upload Issues
- Verify file size limits in both frontend and backend
- Check network connection and timeout settings
- Confirm file type restrictions and MIME type validation
- Inspect server logs for storage permission issues

#### Permission Errors
- Verify user roles and permissions
- Check permission inheritance through folder hierarchy
- Validate token expiration and refresh mechanism
- Ensure proper authentication headers

#### File Preview Issues
- Verify browser compatibility for specific file types
- Check file format validity and potential corruption
- Confirm required plugins and libraries are loaded
- Test with smaller files to isolate size-related issues

#### Shapefile Viewing Problems
- Ensure all required shapefile components (.shp, .dbf, .shx) are present
- Verify shapefile projection information is valid
- Check for memory limitations with large shapefiles
- Confirm browser WebGL support for complex visualizations

## 👥 Contributing

We welcome contributions to the Folder Manager project! Here's how to get started:

1. Fork the repository
2. Create a new branch for your feature or bugfix:
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. Follow our coding standards:
   - Use Angular style guide for frontend code
   - Follow Spring best practices for backend
   - Write comprehensive unit tests
   - Document public APIs and complex logic
4. Create a pull request with detailed description of changes

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Contact

For any inquiries or support requests, please contact:

- **Project Maintainer**: [Your Name]
- **Email**: [your.email@example.com]
- **GitHub**: [github.com/yourusername](https://github.com/yourusername)

---

<div align="center">
  <sub>Built with ❤️ by Zini Yahya</sub>
</div>
