# Document Management System (DMS)

A full-stack Document Management System built with the MEAN stack (MongoDB, Express.js, Angular, Node.js). This system allows users to upload, organize, search, and manage documents with version control and permission management.

## Features

### Core Features
- **Document Upload**: Upload PDFs, images, and documents (DOC, DOCX)
- **Tagging & Categorization**: Organize documents with tags and categories
- **Search & Filter**: Search documents by keywords, tags, or categories
- **User Permissions**: Set view and edit permissions for documents
- **Version Control**: Track document versions with change descriptions
- **Authentication**: Secure user registration and login with JWT
- **Responsive Design**: Mobile-friendly interface

### Key Capabilities
- User dashboard with document statistics
- Document list with filtering and search
- Document detail view with version history
- Permission management for document sharing
- File download for any document version

## Tech Stack

- **Backend**: Node.js, Express.js, MongoDB, Mongoose
- **Frontend**: Angular 16, TypeScript, RxJS
- **Authentication**: JWT (JSON Web Tokens)
- **File Upload**: Multer
- **Styling**: Custom CSS with responsive design

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- Angular CLI (v16 or higher)
- npm or yarn

## Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd DMS
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` directory:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/dms
JWT_SECRET=your-secret-key-change-this-in-production
JWT_EXPIRE=7d
UPLOAD_PATH=./uploads
```

### 3. Frontend Setup

```bash
cd ../frontend
npm install
```

## Running the Application

### 1. Start MongoDB

Make sure MongoDB is running on your system:

```bash
# On Windows
mongod

# On Linux/Mac
sudo systemctl start mongod
# or
brew services start mongodb-community
```

### 2. Start the Backend Server

```bash
cd backend
npm start
# or for development with auto-reload
npm run dev
```

The backend will run on `http://localhost:3000`

### 3. Start the Frontend Development Server

```bash
cd frontend
ng serve
# or
npm start
```

The frontend will run on `http://localhost:4200`

## Usage

1. **Register/Login**: Create a new account or login with existing credentials
2. **Upload Documents**: Click "Upload Document" to add new documents
3. **Search & Filter**: Use the search bar and filters to find documents
4. **Manage Permissions**: Set view/edit permissions for documents you own
5. **Version Control**: Upload new versions of documents with change descriptions
6. **Download**: Download any version of a document

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Documents
- `GET /api/documents` - Get all documents (with search/filter)
- `GET /api/documents/:id` - Get a single document
- `POST /api/documents` - Upload a new document
- `PUT /api/documents/:id` - Update document metadata
- `DELETE /api/documents/:id` - Delete a document
- `POST /api/documents/:id/version` - Upload a new version
- `PUT /api/documents/:id/permissions` - Update permissions
- `GET /api/documents/:id/download/:version` - Download a version

### Users
- `GET /api/users` - Get all users (for permission assignment)

## Project Structure

```
DMS/
├── backend/
│   ├── models/          # MongoDB models
│   ├── routes/          # API routes
│   ├── middleware/      # Authentication middleware
│   ├── uploads/         # Uploaded files (gitignored)
│   └── server.js        # Express server
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/    # Angular components
│   │   │   ├── services/      # Angular services
│   │   │   ├── guards/        # Route guards
│   │   │   └── interceptors/  # HTTP interceptors
│   │   └── styles.css
│   └── angular.json
└── README.md
```

## Security Features

- Password hashing with bcrypt
- JWT-based authentication
- Protected API routes
- File type validation
- File size limits (10MB)

## Future Enhancements

- Document preview
- Advanced search with full-text indexing
- Document comments and annotations
- Email notifications
- Document expiration dates
- Bulk operations
- Advanced analytics

## License

ISC

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

