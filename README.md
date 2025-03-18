# Folder Manager

## Overview
Folder Manager is a web application designed to help users manage folders and files efficiently. It provides features like folder creation, file import, and view toggling between grid and list formats.

## Features
- **Folder Management**: Create, rename, and delete folders.
- **File Import**: Upload files to specific folders.
- **View Toggle**: Switch between grid and list views for better visualization.
- **Responsive Design**: Works on various screen sizes.
- **User Authentication**: Secure login and registration.

## Setup Instructions

### Prerequisites
- Node.js and npm
- Angular CLI
- Java Development Kit (JDK)
- Spring Boot
- MySQL or another compatible database

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd FolderManagerFront
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   ng serve
   ```
4. Open your browser and go to `http://localhost:4200`.

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd FolderManagerBack
   ```
2. Configure the database connection in `application.properties`.
3. Build the project:
   ```bash
   ./mvnw clean install
   ```
4. Run the Spring Boot application:
   ```bash
   ./mvnw spring-boot:run
   ```

## API Endpoints
- **GET /api/folders**: Retrieve all folders.
- **POST /api/folders**: Create a new folder.
- **PUT /api/folders/{id}**: Rename a folder.
- **DELETE /api/folders/{id}**: Delete a folder.
- **POST /api/files**: Upload a file.

## Contributing
1. Fork the repository.
2. Create a new branch for your feature or bugfix.
3. Commit your changes.
4. Push to your branch.
5. Create a pull request.

## License
This project is licensed under the MIT License.

## Contact
For any inquiries, please contact [Your Name] at [Your Email].
