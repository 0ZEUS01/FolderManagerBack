# Folder Manager Backend

A Spring Boot application that provides backend services for a folder management system similar to Google Drive.

## Features

- User authentication and authorization
- Entity-based access control
- Folder and file management with permissions
- File upload and download capabilities
- RESTful API for integration with frontend applications

## Prerequisites

- Java 11 or higher
- Maven
- PostgreSQL database

## Configuration

The application is configured to connect to a PostgreSQL database. Update the `application.properties` file with your database credentials:

```properties
spring.datasource.url=jdbc:postgresql://localhost:5432/docManagerDB
spring.datasource.username=postgres
spring.datasource.password=123
```

## File Storage

Files are stored in the local file system. The default location is the `uploaded_files` directory in the application's root folder. You can change this by modifying the `file.upload-dir` property in `application.properties`.

## Running the Application

```bash
mvn spring-boot:run
```

The application will start on port 8080 by default.

## API Documentation

### Authentication

- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Authenticate a user

### Folders

- `GET /api/folders` - Get all folders (admin only)
- `GET /api/folders/{id}` - Get a specific folder
- `GET /api/folders/parent/{parentId}` - Get all folders with a specific parent
- `POST /api/folders` - Create a new folder
- `PUT /api/folders/{id}` - Update a folder
- `DELETE /api/folders/{id}` - Delete a folder

### Files

- `POST /api/files/upload` - Upload a file
- `GET /api/files/{id}` - Get a file for download
- `GET /api/files/metadata/{id}` - Get file metadata
- `GET /api/files/folder/{folderId}` - Get all files in a folder
- `DELETE /api/files/{id}` - Delete a file

### Permissions

- `GET /api/permissions/folder/{folderId}` - Get all permissions for a folder
- `POST /api/permissions/user` - Set user permissions for a folder
- `POST /api/permissions/entity` - Set entity permissions for a folder
- `DELETE /api/permissions/user` - Remove user permissions for a folder
- `DELETE /api/permissions/entity` - Remove entity permissions for a folder

### Users

- `GET /api/users/me` - Get the current user
- `GET /api/users` - Get all users (admin only)
- `PUT /api/users/me` - Update the current user
- `DELETE /api/users/me` - Delete the current user

### Entities

- `GET /api/entities` - Get all entities
- `GET /api/entities/{id}` - Get a specific entity
- `GET /api/entities/current` - Get the current user's entity
- `POST /api/entities` - Create a new entity (admin only)
- `PUT /api/entities/{id}` - Update an entity (admin only)
- `DELETE /api/entities/{id}` - Delete an entity (admin only)

## Integration with Angular Frontend

This backend is designed to be used with an Angular frontend. To integrate, configure your Angular application to make API calls to this backend's endpoints. The backend supports CORS for development purposes.
