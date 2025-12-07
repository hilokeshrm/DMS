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

// Protected file serving route
app.get('/uploads/:filename', protect, async (req, res) => {
  try {
    const filename = req.params.filename;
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
    const creatorId = document.createdBy.toString();
    
    // Check if user is creator
    if (userId !== creatorId) {
      // Check view/edit permissions
      const hasView = document.permissions.view.some(p => p.toString() === userId);
      const hasEdit = document.permissions.edit.some(p => p.toString() === userId);
      
      if (!hasView && !hasEdit) {
        return res.status(403).json({ 
          message: 'Not authorized to access this file. You do not have permission. Please contact the document owner to grant you access.' 
        });
      }
    }

    // User has permission - serve the file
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

