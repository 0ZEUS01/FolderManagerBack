# Folder Manager | Document management

Folder Manager helps project teams find, preview and share documents. The dashboard surfaces recent folders and files. Permissions govern access, and the access history helps administrators review activity.

![Folder Manager dashboard](screenshots/1.png)

## What's in this repository

| Component | Implementation |
| --- | --- |
| [Web client](FolderManagerFront) | Angular 19 and TypeScript. Browse folders, open previews and manage users. |
| [Backend](src/main/java/com/cid/foldermanagerback) | Java 17, Spring Boot 3.2 and Spring Security. Handles file storage, permissions, user accounts and access history. |
| [Database](schema.sql) | PostgreSQL schema exported from PostgreSQL 17. File contents live in a separately configured upload directory. |

[User management](screenshots/2.png) · [Profile](screenshots/3.png) · [API controllers](src/main/java/com/cid/foldermanagerback/controller)

## Run locally

Use JDK 17, PostgreSQL 17 with psql, Node.js 22 and npm. The Maven wrapper is included. Run the backend from the repository root.

```sh
git clone https://github.com/0ZEUS01/FolderManagerBack.git
cd FolderManagerBack
createdb folder_manager
psql -v ON_ERROR_STOP=1 -d folder_manager -f schema.sql
```

Use an empty database. Review the ownership statements in the dump before importing, especially if the local role differs from `postgres`. Give the application role access to the restored tables and sequences.

Set `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD` in your environment. Choose a writable upload directory outside the repository.

```sh
export SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/folder_manager
mkdir -p "$HOME/folder-manager-uploads"
sh mvnw spring-boot:run "-Dspring-boot.run.arguments=--file.upload-dir=$HOME/folder-manager-uploads"
```

In a second terminal, start the client from the repository root.

```sh
cd FolderManagerFront
npm ci
npm start
```

Open http://localhost:4200. The [development environment](FolderManagerFront/src/environments/environment.development.ts) points to http://localhost:8080. Check the API address in the [other environment](FolderManagerFront/src/environments/environment.ts) before building for a different host.

## Check the workflow

Use two local test accounts with different permissions. Upload a sample PDF, reopen it from recent files, and check its preview. Verify the second account cannot open the file before access is granted. Grant access, retry and review the access history.

The schema alone does not provide a working set of user credentials or uploaded files. Back up the database and the upload directory together.
