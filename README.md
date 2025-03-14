# Folder Manager

A modern web-based file and folder management system built with Spring Boot and Angular. This application provides a secure and intuitive interface for managing files and folders with hierarchical organization, access control, and activity tracking.

## Project Structure

The project is divided into two main components:

### Backend (FolderManagerBack)
- Built with Spring Boot
- Located in `src/main/java/com/cid/foldermanagerback/`
- Key components:
  - `controller/`: REST API endpoints
  - `model/`: Entity definitions
  - `repository/`: Data access layer
  - `service/`: Business logic implementation
  - `config/`: Application configuration
  - `security/`: Authentication and authorization

### Frontend (FolderManagerFront)
- Built with Angular
- Located in `FolderManagerFront/src/app/`
- Key components:
  - `components/`: UI components
  - `services/`: API communication services
  - `models/`: Data type definitions
  - `guards/`: Route protection

## Features

### 1. User Authentication
- Secure login/logout functionality
- Session management
- Role-based access control

### 2. Folder Management
- Create root folders and subfolders
- Rename folders
- Delete folders (with cascade deletion)
- Navigate through folder hierarchy
- Breadcrumb navigation
- Recent folders tracking

### 3. File Management
- Upload files to folders
- Download files
- Rename files
- Delete files
- File type recognition and appropriate icons
- Recent files tracking

### 4. Access Control
- Permission-based access (READ, WRITE, DELETE)
- User-specific permissions
- Entity-level permissions
- Inheritance of permissions through folder hierarchy

### 5. Activity Tracking
- Track folder access history
- Track file access history
- Recent activity dashboard
- User-specific activity logs

### 6. User Interface
- Modern, responsive design
- Grid-based file/folder view
- Context menus for actions
- Drag-and-drop file upload
- Loading indicators
- Error handling and user feedback

## Technical Implementation

### Backend Services

#### 1. File Service
- Handles file operations (upload, download, rename, delete)
- Manages physical file storage
- Tracks file metadata in database

#### 2. Folder Service
- Manages folder hierarchy
- Handles folder operations (create, rename, delete)
- Implements recursive operations for subfolder management

#### 3. Permission Service
- Manages access control
- Validates user permissions
- Handles permission inheritance

#### 4. Access History Service
- Tracks user interactions
- Manages access logs
- Provides recent activity data

### Frontend Components

#### 1. Dashboard Component
- Main interface for file/folder management
- Implements navigation and breadcrumb
- Handles file/folder operations
- Displays recent items

#### 2. Modal Components
- Create folder dialog
- File upload dialog
- Rename dialogs
- Confirmation dialogs

## Database Schema

### Key Tables
1. `users`: User information
2. `folders`: Folder metadata and hierarchy
3. `files`: File metadata and storage information
4. `user_permissions`: User-specific access rights
5. `entity_permissions`: Entity-level access rights
6. `access_history`: Activity tracking

## Setup Instructions

### Backend Setup
1. Ensure Java 17+ is installed
2. Configure database connection in `application.properties`
3. Run `mvn clean install` to build
4. Run `mvn spring-boot:run` to start the server

### Frontend Setup
1. Ensure Node.js and npm are installed
2. Navigate to `FolderManagerFront`
3. Run `npm install` to install dependencies
4. Run `ng serve` to start the development server

## API Documentation

### Folder Endpoints
- `GET /api/folders`: List folders
- `GET /api/folders/{id}`: Get folder details
- `POST /api/folders`: Create folder
- `PUT /api/folders/{id}`: Update folder
- `DELETE /api/folders/{id}`: Delete folder

### File Endpoints
- `GET /api/files/{id}`: Get file metadata
- `GET /api/files/{id}/download`: Download file
- `POST /api/files/upload`: Upload file
- `PUT /api/files/{id}`: Update file metadata
- `DELETE /api/files/{id}`: Delete file

### Access History Endpoints
- `GET /api/access-history/recent`: Get recent activity
- `GET /api/access-history/recent/folders`: Get recent folder access
- `GET /api/access-history/recent/files`: Get recent file access

## Security Considerations

1. Authentication using JWT tokens
2. Password encryption
3. File access validation
4. Permission checking on all operations
5. Input validation and sanitization
6. CSRF protection
7. Secure file storage

## Error Handling

- Comprehensive error messages
- Client-side validation
- Server-side validation
- Appropriate HTTP status codes
- User-friendly error displays

## Future Enhancements

1. File sharing functionality
2. Advanced search capabilities
3. File preview
4. Batch operations
5. File versioning
6. Collaborative features
7. Integration with cloud storage

## Contributing

Please read CONTRIBUTING.md for details on our code of conduct and the process for submitting pull requests.

## License

This project is licensed under the MIT License - see the LICENSE.md file for details
