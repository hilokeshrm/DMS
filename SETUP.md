# Complete Setup Guide - Document Management System (DMS)

This guide will walk you through setting up and running the Document Management System from scratch.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Installing Prerequisites](#installing-prerequisites)
3. [Project Setup](#project-setup)
4. [Database Setup](#database-setup)
5. [Backend Setup](#backend-setup)
6. [Frontend Setup](#frontend-setup)
7. [Running the Application](#running-the-application)
8. [Troubleshooting](#troubleshooting)
9. [Production Deployment](#production-deployment)

---

## Prerequisites

Before starting, ensure you have the following installed:

### Required Software:
1. **Node.js** (v14 or higher) - JavaScript runtime
2. **MongoDB** (v4.4 or higher) - Database
3. **npm** (comes with Node.js) - Package manager
4. **Git** (optional) - Version control

### Recommended:
- **Visual Studio Code** or any code editor
- **Postman** or **Thunder Client** - For API testing (optional)

---

## Installing Prerequisites

### 1. Install Node.js

#### Windows:
1. Visit [https://nodejs.org/](https://nodejs.org/)
2. Download the **LTS (Long Term Support)** version
3. Run the installer (.msi file)
4. Follow the installation wizard (accept defaults)
5. Verify installation:
   ```powershell
   node --version
   npm --version
   ```
   You should see version numbers (e.g., v18.17.0)

#### macOS:
```bash
# Using Homebrew (recommended)
brew install node

# Or download from nodejs.org
```

#### Linux (Ubuntu/Debian):
```bash
# Update package index
sudo apt update

# Install Node.js
sudo apt install nodejs npm

# Verify installation
node --version
npm --version
```

### 2. Install MongoDB

#### Windows:
1. Visit [https://www.mongodb.com/try/download/community](https://www.mongodb.com/try/download/community)
2. Select:
   - Version: Latest
   - Platform: Windows
   - Package: MSI
3. Download and run the installer
4. Choose "Complete" installation
5. Install as a Windows Service (recommended)
6. Install MongoDB Compass (GUI tool) - optional but helpful
7. Verify installation:
   ```powershell
   mongod --version
   ```

#### macOS:
```bash
# Using Homebrew
brew tap mongodb/brew
brew install mongodb-community

# Start MongoDB
brew services start mongodb-community
```

#### Linux (Ubuntu/Debian):
```bash
# Import MongoDB public GPG key
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -

# Create list file
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list

# Update and install
sudo apt-get update
sudo apt-get install -y mongodb-org

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod
```

### 3. Verify MongoDB is Running

#### Windows:
```powershell
# Check if MongoDB service is running
Get-Service | Where-Object {$_.Name -like "*mongo*"}

# Or start it manually
net start MongoDB
```

#### macOS/Linux:
```bash
# Check status
sudo systemctl status mongod

# Start if not running
sudo systemctl start mongod
```

---

## Project Setup

### 1. Clone or Download the Project

If you have Git:
```bash
git clone <repository-url>
cd DMS
```

Or download and extract the project folder.

### 2. Verify Project Structure

Your project should have this structure:
```
DMS/
├── backend/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── uploads/ (created automatically)
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   ├── angular.json
│   └── package.json
└── README.md
```

---

## Database Setup

### 1. Start MongoDB

#### Windows:
- MongoDB should start automatically as a service
- If not, open Services (services.msc) and start "MongoDB"

#### macOS:
```bash
brew services start mongodb-community
```

#### Linux:
```bash
sudo systemctl start mongod
```

### 2. Verify MongoDB Connection

Open a new terminal and run:
```bash
# Windows
mongosh

# macOS/Linux
mongo
```

If connected, you'll see:
```
Current Mongosh Log ID: ...
Connecting to: mongodb://127.0.0.1:27017
```

Type `exit` to leave the MongoDB shell.

---

## Backend Setup

### 1. Navigate to Backend Directory

```bash
cd backend
```

### 2. Install Dependencies

```bash
npm install
```

This will install all required packages:
- express
- mongoose
- bcryptjs
- jsonwebtoken
- multer
- cors
- dotenv
- express-validator

**Expected output:**
```
added 167 packages, and audited 168 packages in 26s
```

### 3. Create Environment File

Create a file named `.env` in the `backend` directory:

**Windows (PowerShell):**
```powershell
New-Item -Path .env -ItemType File
```

**macOS/Linux:**
```bash
touch .env
```

### 4. Configure Environment Variables

Open `.env` file and add:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/dms
JWT_SECRET=your-super-secret-key-change-this-in-production-2024
JWT_EXPIRE=7d
UPLOAD_PATH=./uploads
```

**Important Notes:**
- `JWT_SECRET`: Change this to a strong random string in production
- `MONGODB_URI`: Default MongoDB connection string
- `PORT`: Backend server port (default: 3000)

### 5. Create Uploads Directory

The uploads directory is created automatically, but you can create it manually:

```bash
# Windows
mkdir uploads

# macOS/Linux
mkdir -p uploads
```

### 6. Test Backend Setup

```bash
node server.js
```

You should see:
```
MongoDB Connected
Server running on port 3000
```

Press `Ctrl+C` to stop the server.

---

## Frontend Setup

### 1. Navigate to Frontend Directory

Open a **new terminal window** (keep backend terminal open if running):

```bash
cd frontend
```

### 2. Install Dependencies

```bash
npm install
```

This will install Angular and all required packages. This may take 3-5 minutes.

**Expected output:**
```
added 922 packages, and audited 923 packages in 3m
```

### 3. Verify Angular CLI

The Angular CLI is included as a dev dependency. You can use it via npx:

```bash
npx ng version
```

---

## Running the Application

### Option 1: Run Both Servers Manually (Recommended for Development)

#### Terminal 1 - Backend:
```bash
cd backend
node server.js
```

You should see:
```
MongoDB Connected
Server running on port 3000
```

#### Terminal 2 - Frontend:
```bash
cd frontend
npm start
# or
npx ng serve
```

You should see:
```
** Angular Live Development Server is listening on localhost:4200 **
** Compiled successfully **
```

### Option 2: Use npm Scripts (From Root Directory)

If you have scripts in root `package.json`:

```bash
# Terminal 1 - Backend
npm run start-backend

# Terminal 2 - Frontend  
npm run start-frontend
```

### 3. Access the Application

1. Open your browser
2. Navigate to: **http://localhost:4200**
3. You should see the login page

### 4. First Time Setup

1. **Register a new account:**
   - Click "Register here" or go to http://localhost:4200/register
   - Fill in:
     - Name
     - Email
     - Password (minimum 6 characters)
   - Click "Register"

2. **Login:**
   - Use your registered credentials
   - You'll be redirected to the dashboard

3. **Upload your first document:**
   - Click "Upload Document" in the navbar
   - Select a file (PDF, image, DOC, DOCX)
   - Fill in document details
   - Click "Upload Document"

---

## Troubleshooting

### Backend Issues

#### MongoDB Connection Error
**Error:** `MongoDB connection error: ...`

**Solutions:**
1. Verify MongoDB is running:
   ```bash
   # Windows
   Get-Service | Where-Object {$_.Name -like "*mongo*"}
   
   # macOS/Linux
   sudo systemctl status mongod
   ```

2. Start MongoDB if not running:
   ```bash
   # Windows - Open Services and start MongoDB
   # macOS
   brew services start mongodb-community
   
   # Linux
   sudo systemctl start mongod
   ```

3. Check MongoDB URI in `.env` file

#### Port 3000 Already in Use
**Error:** `Error: listen EADDRINUSE: address already in use :::3000`

**Solutions:**
1. Find and stop the process using port 3000:
   ```bash
   # Windows
   netstat -ano | findstr :3000
   # Note the PID, then:
   taskkill /PID <PID> /F
   
   # macOS/Linux
   lsof -ti:3000 | xargs kill -9
   ```

2. Or change the port in `backend/.env`:
   ```env
   PORT=3001
   ```
   Then update frontend API URL in `frontend/src/app/services/*.ts` files

#### Module Not Found Errors
**Error:** `Cannot find module '...'`

**Solution:**
```bash
cd backend
rm -rf node_modules package-lock.json
npm install
```

### Frontend Issues

#### Port 4200 Already in Use
**Error:** `Port 4200 is already in use`

**Solutions:**
1. Stop the process using port 4200
2. Or use a different port:
   ```bash
   ng serve --port 4201
   ```

#### Angular CLI Not Found
**Error:** `'ng' is not recognized`

**Solution:**
```bash
# Use npx instead
npx ng serve

# Or install globally (not recommended)
npm install -g @angular/cli
```

#### Compilation Errors
**Error:** Various TypeScript/compilation errors

**Solutions:**
1. Clear Angular cache:
   ```bash
   cd frontend
   rm -rf .angular node_modules
   npm install
   ```

2. Check Node.js version (should be v14+):
   ```bash
   node --version
   ```

#### CORS Errors
**Error:** `Access to XMLHttpRequest has been blocked by CORS policy`

**Solution:**
- Verify backend CORS is enabled in `backend/server.js`
- Check that backend is running on port 3000
- Verify API URL in frontend services matches backend port

### General Issues

#### Cannot See Documents
**Problem:** Documents list is empty or shows error

**Solutions:**
1. Check browser console (F12) for errors
2. Verify you're logged in (check for JWT token in localStorage)
3. Check backend terminal for errors
4. Verify MongoDB has documents:
   ```bash
   mongosh dms
   db.documents.find().pretty()
   ```

#### Images/PDFs Not Loading
**Problem:** Preview not showing

**Solutions:**
1. Check file exists in `backend/uploads/` directory
2. Verify file URL in browser console
3. Check backend terminal for file serving errors
4. Try accessing file directly: `http://localhost:3000/uploads/filename.jpg`

#### Authentication Issues
**Problem:** Can't login or getting 401 errors

**Solutions:**
1. Clear browser localStorage:
   ```javascript
   // In browser console (F12)
   localStorage.clear()
   ```
2. Register a new account
3. Check JWT_SECRET in backend `.env` matches
4. Verify token is being sent in requests (check Network tab)

---

## Production Deployment

### Backend Production Setup

1. **Update `.env` file:**
   ```env
   PORT=3000
   MONGODB_URI=mongodb://your-production-mongodb-uri/dms
   JWT_SECRET=strong-random-secret-key-here
   JWT_EXPIRE=7d
   NODE_ENV=production
   ```

2. **Use PM2 for process management:**
   ```bash
   npm install -g pm2
   cd backend
   pm2 start server.js --name dms-backend
   pm2 save
   pm2 startup
   ```

3. **Set up reverse proxy (Nginx):**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       
       location /api {
           proxy_pass http://localhost:3000;
       }
   }
   ```

### Frontend Production Build

1. **Build the application:**
   ```bash
   cd frontend
   ng build --configuration production
   ```

2. **Output will be in `frontend/dist/dms-frontend/`**

3. **Serve with a web server:**
   - Copy files to Nginx/Apache
   - Or use Express to serve static files

### Security Checklist

- [ ] Change JWT_SECRET to a strong random string
- [ ] Use HTTPS in production
- [ ] Set up proper CORS origins
- [ ] Use environment variables for all secrets
- [ ] Set up file upload size limits
- [ ] Implement rate limiting
- [ ] Use a production MongoDB instance
- [ ] Set up proper file storage (S3, Azure Blob, etc.)
- [ ] Enable MongoDB authentication
- [ ] Set up regular backups

---

## Quick Start Commands

### Development

```bash
# Terminal 1 - Backend
cd backend
npm install
# Create .env file with configuration
node server.js

# Terminal 2 - Frontend
cd frontend
npm install
npm start
```

### Production

```bash
# Backend
cd backend
npm install --production
pm2 start server.js

# Frontend
cd frontend
npm install
ng build --prod
# Deploy dist/dms-frontend/ to web server
```

---

## Additional Resources

- **Node.js Documentation:** https://nodejs.org/docs/
- **MongoDB Documentation:** https://docs.mongodb.com/
- **Angular Documentation:** https://angular.io/docs
- **Express.js Documentation:** https://expressjs.com/

---

## Support

If you encounter issues not covered in this guide:

1. Check the browser console (F12) for errors
2. Check backend terminal for error logs
3. Verify all prerequisites are installed correctly
4. Ensure MongoDB is running
5. Check that ports 3000 and 4200 are available

---

## Project Structure Overview

```
DMS/
├── backend/                 # Node.js/Express backend
│   ├── models/              # MongoDB models (User, Document)
│   ├── routes/              # API routes (auth, documents, users)
│   ├── middleware/          # Authentication middleware
│   ├── uploads/             # Uploaded files (gitignored)
│   ├── .env                 # Environment variables (create this)
│   ├── package.json         # Backend dependencies
│   └── server.js            # Express server entry point
│
├── frontend/                # Angular frontend
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/  # Angular components
│   │   │   ├── services/    # HTTP services
│   │   │   ├── guards/      # Route guards
│   │   │   └── interceptors/# HTTP interceptors
│   │   └── styles.css      # Global styles
│   ├── angular.json         # Angular configuration
│   └── package.json         # Frontend dependencies
│
├── README.md                # Project overview
└── SETUP.md                 # This file
```

---

**Last Updated:** December 2024

**Version:** 1.0.0
