# Folder Manager Application

A modern web application for managing files and folders with a clean, intuitive interface. Built with Angular 17 and Spring Boot.

## Features

### User Interface
- Modern, responsive design with a clean layout
- Intuitive navigation with breadcrumb support
- Quick access to recent folders and files
- Drag-and-drop file upload support
- Loading indicators for better user experience
- Three-dots menu for folder and file actions
- Click-outside behavior for dropdowns and menus

### Folder Management
- Create root folders and subfolders
- Rename folders
- Delete folders (with confirmation)
- Navigate through folder hierarchy
- Breadcrumb navigation
- Back/Forward navigation support
- Quick access to recent folders

### File Management
- Upload multiple files via drag-and-drop or file picker
- Download files
- Rename files
- Delete files (with confirmation)
- File type icons based on extension
- Quick access to recent files
- Maximum file size limit of 100MB

### User Features
- User authentication (login/register)
- User profile management
- Secure session handling
- Logout functionality

### Recent Access
- Track recently accessed folders and files
- Quick access to recent items
- Access history recording for:
  - Folder opens
  - File downloads
  - File opens

### Security Features
- JWT-based authentication
- Secure file uploads
- Protected routes
- Session management
- Input validation

## Technical Stack

### Frontend
- Angular 17
- TypeScript
- SCSS for styling
- Font Awesome icons
- Standalone components
- Modern Angular features (signals, control flow)

### Backend
- Spring Boot
- Java
- Spring Security
- JWT Authentication
- PostgreSQL database
- JPA/Hibernate
- Maven for dependency management

## Getting Started

### Prerequisites
- Node.js (v18 or later)
- Java 17 or later
- PostgreSQL
- Maven

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd FolderManagerFront
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   ng serve
   ```
4. Access the application at `http://localhost:4200`

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd FolderManagerBack
   ```
2. Configure the database connection in `application.properties`
3. Build the project:
   ```bash
   mvn clean install
   ```
4. Run the application:
   ```bash
   mvn spring-boot:run
   ```
5. The API will be available at `http://localhost:8080`

## Project Structure

### Frontend
```
FolderManagerFront/
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   ├── dashboard/
│   │   │   ├── login/
│   │   │   └── register/
│   │   ├── services/
│   │   ├── models/
│   │   └── directives/
│   ├── assets/
│   └── environments/
```

### Backend
```
FolderManagerBack/
├── src/
│   ├── main/
│   │   ├── java/
│   │   │   └── com/cid/foldermanagerback/
│   │   │       ├── controller/
│   │   │       ├── service/
│   │   │       ├── repository/
│   │   │       ├── model/
│   │   │       └── config/
│   │   └── resources/
└── pom.xml
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/logout` - User logout

### Folders
- `GET /api/folders/root` - Get root folders
- `GET /api/folders/{id}/contents` - Get folder contents
- `POST /api/folders` - Create new folder
- `PUT /api/folders/{id}` - Update folder
- `DELETE /api/folders/{id}` - Delete folder
- `GET /api/folders/{id}/path` - Get folder path

### Files
- `GET /api/files` - Get files in current folder
- `POST /api/files/upload` - Upload files
- `GET /api/files/{id}/download` - Download file
- `PUT /api/files/{id}` - Update file
- `DELETE /api/files/{id}` - Delete file

### Access History
- `GET /api/access-history/recent` - Get recent access history
- `POST /api/access-history/folder/{id}` - Record folder access
- `POST /api/access-history/file/{id}` - Record file access

## Contributing
1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License
This project is licensed under the MIT License - see the LICENSE file for details.
