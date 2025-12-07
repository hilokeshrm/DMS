const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Protect uploads directory - require authentication
const { protect } = require('./middleware/auth');
const Document = require('./models/Document');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const User = require('./models/User');

// Custom auth middleware for file serving that accepts token from query or header
const protectFile = async (req, res, next) => {
  try {
    let token;

    // Try to get token from Authorization header first
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
      console.log('Token found in Authorization header');
    }
    // Fallback: try to get token from query parameter (for images/iframes)
    else if (req.query.token) {
      token = req.query.token;
      console.log('Token found in query parameter');
    }

    if (!token) {
      console.log('No token found in request:', {
        hasAuthHeader: !!req.headers.authorization,
        hasQueryToken: !!req.query.token,
        url: req.url
      });
      return res.status(401).json({ message: 'Not authorized to access this file. Token is required.' });
    }

    try {
      const jwtSecret = process.env.JWT_SECRET || 'your-secret-key';
      const decoded = jwt.verify(token, jwtSecret);
      req.user = await User.findById(decoded.id);
      
      if (!req.user) {
        console.log('User not found for token:', decoded.id);
        return res.status(401).json({ message: 'User not found' });
      }
      
      console.log('Authentication successful for user:', req.user.email);
      next();
    } catch (err) {
      console.error('JWT verification error:', err.message);
      return res.status(401).json({ 
        message: 'Not authorized to access this file. Invalid or expired token.',
        error: err.message 
      });
    }
  } catch (error) {
    console.error('Error in protectFile middleware:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Protected file serving route
app.get('/uploads/:filename', protectFile, async (req, res) => {
  console.log('File serving route hit:', req.url, 'Query:', req.query);
  try {
    const filename = decodeURIComponent(req.params.filename);
    const filePath = path.join(__dirname, 'uploads', filename);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'File not found' });
    }

    // Find document that contains this file - search in versions array
    const documents = await Document.find({});
    let document = null;
    
    for (const doc of documents) {
      const hasFile = doc.versions.some(v => {
        if (!v.filePath) return false;
        const versionFilename = v.filePath.split(/[\\\/]/).pop();
        return versionFilename === filename;
      });
      if (hasFile) {
        document = doc;
        break;
      }
    }

    if (!document) {
      return res.status(404).json({ message: 'Document not found for this file' });
    }

    // Check if user has permission to view this document
    const userId = req.user._id.toString();
    const userIdObj = req.user._id;
    const creatorId = document.createdBy.toString();
    
    console.log('File access check:', {
      filename,
      userId,
      creatorId,
      isOwner: userId === creatorId
    });
    
    // Check if user is creator (owner always has access)
    if (userId === creatorId) {
      console.log('✓ User is owner - access granted');
      // Owner has permission - serve the file
      return res.sendFile(filePath);
    }
    
    // User is not owner - check view/edit permissions
    const hasView = (document.permissions.view || []).some(p => {
      const pId = p.toString ? p.toString() : String(p);
      // Try multiple comparison methods for robustness
      if (pId === userId) return true;
      if (p.equals && typeof p.equals === 'function') {
        return p.equals(userIdObj);
      }
      return String(p) === String(userId);
    });
    
    const hasEdit = (document.permissions.edit || []).some(p => {
      const pId = p.toString ? p.toString() : String(p);
      // Try multiple comparison methods for robustness
      if (pId === userId) return true;
      if (p.equals && typeof p.equals === 'function') {
        return p.equals(userIdObj);
      }
      return String(p) === String(userId);
    });
    
    console.log('Permission check:', {
      hasView,
      hasEdit,
      viewPermissions: document.permissions.view?.map(p => p.toString()),
      editPermissions: document.permissions.edit?.map(p => p.toString())
    });
    
    if (!hasView && !hasEdit) {
      return res.status(403).json({ 
        message: 'Not authorized to access this file. You do not have permission. Please contact the document owner to grant you access.' 
      });
    }

    // User has permission - serve the file
    console.log('✓ User has permission - serving file');
    res.sendFile(filePath);
  } catch (error) {
    console.error('Error serving file:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/dms', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB Connected'))
.catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/documents', require('./routes/documents'));
app.use('/api/users', require('./routes/users'));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!', error: err.message });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

