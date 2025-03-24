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

## Setup Instructions

### Prerequisites
- Node.js (v14+) and npm (v6+)
- Angular CLI (v15.0.0)
- Java Development Kit (JDK 11+)
- Spring Boot (v2.7+)
- MySQL (v8.0+) or compatible database

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd FolderManagerFront
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   ```bash
   # src/environments/environment.prod.ts
   export const environment = {
     production: true,
     apiUrl: 'your-api-url',
     maxUploadSize: 100000000, // in bytes
     supportedFileTypes: ['*'],
     defaultViewMode: 'grid'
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
   ```

3. Build the project:
   ```bash
   ./mvnw clean install
   ```

4. Run the Spring Boot application:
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
- **DELETE /api/files/{id}**: Delete file
- **GET /api/files/recent**: Get recent files

### Permission Management
- **GET /api/permissions/{folderId}**: Get folder permissions
- **POST /api/permissions**: Set permissions
- **PUT /api/permissions**: Update permissions
- **DELETE /api/permissions/{id}**: Remove permission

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
