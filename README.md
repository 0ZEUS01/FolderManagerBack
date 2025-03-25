# Folder Manager

## Overview
Folder Manager is a web application designed to help users manage folders and files efficiently. It provides features like folder creation, file import, and view toggling between grid and list formats. The application includes a powerful dashboard component for intuitive file and folder management with browser-like navigation.

## Features

### Core Features
- **Folder Management**: Create, rename, and delete folders
- **File Import**: Upload files to specific folders
- **View Toggle**: Switch between grid and list views for better visualization
- **Responsive Design**: Works on various screen sizes
- **User Authentication**: Secure login and registration
- **File Preview**: View files directly in the application without downloading
- **Geographic Data Visualization**: View .shp files on interactive maps

### Dashboard Component Features
- **Advanced Navigation**
  - Breadcrumb navigation for folder hierarchy
  - Browser-like back/forward navigation
  - Home button for quick access to root directory
  - Recent items access on home page

- **File & Folder Operations**
  - Drag & drop file upload
  - Folder creation and organization
  - File/folder renaming and deletion
  - Custom folder ordering
  - Pinned folders for quick access

- **Permission System**
  - User-specific permissions
  - Permission inheritance
  - Bulk permission management
  - Role-based access control

- **File Preview System**
  - Image preview (PNG, JPG, GIF, etc.)
  - PDF document viewer
  - Text file reader
  - Geographic data visualization (.shp files)
  - Preview size controls and zoom functionality
  - Download option from preview screen

## Setup Instructions

### Prerequisites
- Node.js (v14+) and npm (v6+)
- Angular CLI (v15.0.0)
- Java Development Kit (JDK 11+)
- Spring Boot (v2.7+)
- MySQL (v8.0+) or compatible database
- Leaflet.js (for map visualization)
- ShpJS or similar library for Shapefile parsing

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd FolderManagerFront
   ```

2. Install dependencies:
   ```bash
   npm install
   npm install leaflet shpjs pdfjs-dist ngx-image-viewer
   ```

3. Configure environment variables:
   ```bash
   # src/environments/environment.prod.ts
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

4. Run the development server:
   ```bash
   ng serve
   ```

5. For production build:
   ```bash
   ng build --configuration production
   ```

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd FolderManagerBack
   ```

2. Configure the database in `application.properties`:
   ```properties
   spring.datasource.url=jdbc:mysql://localhost:3306/folder_manager
   spring.datasource.username=your_username
   spring.datasource.password=your_password
   spring.jpa.hibernate.ddl-auto=update
   
   # File upload settings
   spring.servlet.multipart.max-file-size=100MB
   spring.servlet.multipart.max-request-size=100MB
   
   # JWT Configuration
   jwt.secret=your_jwt_secret
   jwt.expiration=86400000
   
   # SHP file processing
   geo.shp.temp.directory=/tmp/shp
   ```

3. Add required dependencies to pom.xml:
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

4. Build the project:
   ```bash
   ./mvnw clean install
   ```

5. Run the Spring Boot application:
   ```bash
   ./mvnw spring-boot:run
   ```

## API Endpoints

### Folder Operations
- **GET /api/folders**: Retrieve all folders
- **GET /api/folders/{id}**: Get folder by ID
- **GET /api/folders/{id}/contents**: Get folder contents
- **POST /api/folders**: Create a new folder
- **PUT /api/folders/{id}**: Update folder
- **DELETE /api/folders/{id}**: Delete folder
- **GET /api/folders/recent**: Get recent folders

### File Operations
- **POST /api/files/upload**: Upload file(s)
- **GET /api/files/{id}**: Download file
- **GET /api/files/{id}/preview**: Get file preview data
- **GET /api/files/{id}/content**: Stream file content
- **DELETE /api/files/{id}**: Delete file
- **GET /api/files/recent**: Get recent files

### Geographic File Operations
- **GET /api/files/{id}/geo**: Get GeoJSON data for Shapefile
- **GET /api/files/{id}/geo/metadata**: Get metadata for Shapefile
- **GET /api/files/{id}/geo/attributes**: Get attribute data for Shapefile
- **GET /api/files/{id}/geo/bounds**: Get bounding box for Shapefile

### Permission Management
- **GET /api/permissions/{folderId}**: Get folder permissions
- **POST /api/permissions**: Set permissions
- **PUT /api/permissions**: Update permissions
- **DELETE /api/permissions/{id}**: Remove permission

## File Preview Component

The File Preview system allows users to view files directly in the application without downloading them. It supports multiple file types including:

### Supported File Types
1. **Images**: PNG, JPG, JPEG, GIF, BMP, SVG
2. **Documents**: PDF, TXT, MD
3. **Geographic Data**: SHP

### Features
- **Contextual Preview**: Preview adapts based on file type
- **Controls**: Zoom, rotate, and navigation controls for applicable file types
- **Responsive Design**: Works on all screen sizes
- **Full-screen Mode**: Expand preview to full screen
- **Download Option**: Download file from preview interface

### Geographic Data Visualization
For SHP files, the system provides:
- Interactive map display using Leaflet.js
- Layer controls for multi-layer shapefiles
- Attribute data display
- Zoom and pan controls
- Base map selection
- Feature highlighting
- Measurement tools

## Deployment

### Frontend Deployment
1. Build the production version:
   ```bash
   ng build --configuration production
   ```

2. Deploy the contents of `dist/folder-manager` to your web server
   - For Apache: Copy to `/var/www/html`
   - For Nginx: Copy to `/usr/share/nginx/html`

3. Configure web server:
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
1. Create production JAR:
   ```bash
   ./mvnw clean package -Pprod
   ```

2. Run the JAR file:
   ```bash
   java -jar target/folder-manager-backend.jar --spring.profiles.active=prod
   ```

3. Or use Docker:
   ```bash
   docker build -t folder-manager-backend .
   docker run -p 8080:8080 folder-manager-backend
   ```

## Performance Optimization
- Frontend lazy loading for large folders
- Image compression for thumbnails
- Caching for frequently accessed items
- Database indexing for quick searches
- Connection pooling for database operations
- Shapefile data caching and optimization
- Pagination for large shapefile datasets

## Security Considerations
1. **Authentication**
   - JWT token-based authentication
   - Token refresh mechanism
   - Session management

2. **File Security**
   - File type validation
   - Size restrictions
   - Malware scanning
   - Secure file storage
   - Preview sanitization for text/html content

3. **Permission System**
   - Role-based access control
   - Folder-level permissions
   - Permission inheritance

## Troubleshooting

### Common Issues
1. **Navigation Problems**
   - Clear browser cache
   - Check localStorage quota
   - Verify API endpoints

2. **Upload Issues**
   - Check file size limits
   - Verify network connection
   - Check file type restrictions

3. **Permission Errors**
   - Verify user roles
   - Check permission inheritance
   - Validate token expiration
   
4. **File Preview Issues**
   - Check browser compatibility
   - Verify file format is valid
   - Check for required plugins
   - Ensure browser supports required features
   
5. **Shapefile Viewing Problems**
   - Ensure all required shapefile components (.shp, .dbf, .shx) are present
   - Check shapefile projection information
   - Verify file is not corrupted
   - Check browser WebGL support for complex shapefiles

## Contributing
1. Fork the repository
2. Create a new branch for your feature or bugfix
3. Follow coding standards:
   - Use Angular style guide
   - Follow Spring best practices
   - Write unit tests
4. Create a pull request

## License
This project is licensed under the MIT License.

## Contact
For any inquiries, please contact [Your Name] at [Your Email].
