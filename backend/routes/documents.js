const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Document = require('../models/Document');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Allow PDFs, images, and documents
  const allowedExtensions = /\.(jpeg|jpg|png|gif|pdf|doc|docx)$/i;
  const extname = allowedExtensions.test(path.extname(file.originalname));
  
  // Check MIME types (some browsers may not send correct MIME for DOC/DOCX)
  const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ];
  
  const mimetype = allowedMimeTypes.includes(file.mimetype);

  if (extname && (mimetype || extname)) {
    return cb(null, true);
  } else {
    cb(new Error('Only PDFs, images (JPEG, PNG, GIF), and documents (DOC, DOCX) are allowed'));
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: fileFilter
});

// Helper function to get user ID (handles both ObjectId and populated objects)
const getUserId = (user) => {
  if (!user) {
    console.log('getUserId: user is null/undefined');
    return null;
  }
  
  // If it's already a string, return it
  if (typeof user === 'string') {
    return user;
  }
  
  // If it's an ObjectId, convert to string
  if (user.toString && typeof user.toString === 'function') {
    const id = user._id ? user._id.toString() : user.toString();
    return id;
  }
  
  // If it has _id property (populated object)
  if (user._id) {
    return user._id.toString ? user._id.toString() : String(user._id);
  }
  
  // Fallback: try to convert to string
  return String(user);
};

// Helper function to check if user has access (owner or shared with)
const hasAccess = (document, userId) => {
  if (!document || !userId) {
    console.log('hasAccess: Missing document or userId');
    return false;
  }
  
  const creatorId = getUserId(document.createdBy);
  const currentUserId = userId.toString ? userId.toString() : String(userId);
  
  console.log('Permission check - Creator ID:', creatorId, 'Current User ID:', currentUserId);
  
  // Check if user is the creator (owner always has access)
  if (creatorId === currentUserId) {
    console.log('User is the owner - access granted');
    return true;
  }
  
  // Check if user is in sharedWith array
  const isShared = document.sharedWith && document.sharedWith.some(sharedUser => {
    const sharedUserId = getUserId(sharedUser);
    const matches = sharedUserId === currentUserId;
    if (matches) console.log('User is shared with - access granted');
    return matches;
  });
  
  console.log('Final permission result:', isShared);
  return isShared;
};

// For backward compatibility and edit operations, owner can always edit
const hasEditPermission = (document, userId) => {
  const creatorId = getUserId(document.createdBy);
  const currentUserId = userId.toString ? userId.toString() : String(userId);
  
  // Only owner can edit (shared users can only view)
  return creatorId === currentUserId;
};

// @route   POST /api/documents
// @desc    Upload a new document
// @access  Private
router.post('/', protect, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a file' });
    }

    const { title, description, tags, category } = req.body;
    
    const tagArray = tags ? (typeof tags === 'string' ? tags.split(',').map(t => t.trim()) : tags) : [];

    const document = await Document.create({
      title: title || req.file.originalname,
      description: description || '',
      tags: tagArray,
      category: category || 'Uncategorized',
      createdBy: req.user._id,
      versions: [{
        version: 1,
        filePath: req.file.path,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        uploadedBy: req.user._id
      }]
    });

    res.status(201).json({
      success: true,
      document
    });
  } catch (error) {
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/documents
// @desc    Get all documents (with permissions check)
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    console.log('GET /api/documents - User ID:', userId);
    console.log('User ID type:', typeof userId, userId.constructor.name);
    
    const { search, tag, category } = req.query;
    
    // Build base permission query - user can see documents they created OR documents shared with them
    // MongoDB automatically matches ObjectIds in arrays, but we'll be explicit
    const permissionConditions = [
      { createdBy: userId },
      { sharedWith: userId }
    ];

    // Build the main query
    let query = {
      $or: permissionConditions
    };

    // Build additional filters array
    const additionalFilters = [];

    // Add search filter
    if (search) {
      additionalFilters.push({ $text: { $search: search } });
    }

    // Add tag filter
    if (tag) {
      additionalFilters.push({ tags: tag });
    }

    // Add category filter
    if (category) {
      additionalFilters.push({ category: category });
    }

    // Combine all filters
    if (additionalFilters.length > 0) {
      query.$and = [
        { $or: permissionConditions },
        ...additionalFilters
      ];
      // Remove the standalone $or since we're using it in $and
      delete query.$or;
    }

    console.log('MongoDB Query:', JSON.stringify(query, null, 2));

    // First, let's also check what documents exist and their sharing
    const allDocs = await Document.find({}).select('_id title createdBy sharedWith');
    console.log(`Total documents in DB: ${allDocs.length}`);
    allDocs.forEach(doc => {
      const sharedUsers = (doc.sharedWith || []).map(p => p.toString());
      console.log(`Doc ${doc._id}: createdBy=${doc.createdBy.toString()}, sharedWith=[${sharedUsers.join(',')}]`);
    });

    const documents = await Document.find(query)
      .populate('createdBy', 'name email')
      .populate('sharedWith', 'name email')
      .populate('versions.uploadedBy', 'name email')
      .sort({ updatedAt: -1 });

    console.log(`Found ${documents.length} documents for user ${userId}`);

    res.json({
      success: true,
      count: documents.length,
      documents
    });
  } catch (error) {
    console.error('Error in GET /api/documents:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/documents/:id
// @desc    Get a single document
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    // First get document without populate to check raw createdBy
    let document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Get user ID - handle both ObjectId and string
    const userId = req.user._id.toString();
    const userIdObj = req.user._id;
    const creatorId = document.createdBy.toString();

    // Debug logging
    console.log('=== Permission Check for Document Detail ===');
    console.log('Document ID:', req.params.id);
    console.log('Document Title:', document.title);
    console.log('Current user ID (string):', userId);
    console.log('Current user ID (ObjectId):', userIdObj);
    console.log('Document creator ID:', creatorId);
    console.log('Is creator?', userId === creatorId);
    
    // Log shared users
    const sharedUserIds = (document.sharedWith || []).map(p => p.toString());
    console.log('Shared users (as strings):', sharedUserIds);
    console.log('Shared users (raw):', document.sharedWith);

    // Check if user is the creator (owner always has access)
    if (userId === creatorId) {
      console.log('✓ User is owner - access granted');
    } else {
      // Check if user is in sharedWith array
      const isShared = (document.sharedWith || []).some(p => {
        const pId = p.toString ? p.toString() : String(p);
        // Try multiple comparison methods
        let matches = false;
        if (pId === userId) {
          matches = true;
        } else if (p.equals && typeof p.equals === 'function') {
          matches = p.equals(userIdObj);
        } else if (String(p) === String(userId)) {
          matches = true;
        }
        if (matches) {
          console.log('✓ Found shared user match:', pId, '===', userId);
        }
        return matches;
      });
      
      console.log('Is shared with user?', isShared);
      
      if (!isShared) {
        console.log('✗ Permission denied - User not in sharedWith array');
        console.log('User ID being checked:', userId);
        console.log('Available shared user IDs:', sharedUserIds);
        return res.status(403).json({ 
          message: 'Not authorized to view this document. This document has not been shared with you.',
          debug: {
            userId: userId,
            creatorId: creatorId,
            isOwner: userId === creatorId,
            sharedUsers: sharedUserIds
          }
        });
      }
      console.log('✓ User has access - document is shared with them');
    }

    // Now populate for response
    document = await Document.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('sharedWith', 'name email')
      .populate('versions.uploadedBy', 'name email');

    res.json({
      success: true,
      document
    });
  } catch (error) {
    console.error('Error in GET /api/documents/:id:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/documents/:id
// @desc    Update document metadata
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (!hasEditPermission(document, req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to edit this document' });
    }

    const { title, description, tags, category } = req.body;
    
    if (title) document.title = title;
    if (description !== undefined) document.description = description;
    if (tags) {
      document.tags = typeof tags === 'string' ? tags.split(',').map(t => t.trim()) : tags;
    }
    if (category) document.category = category;
    document.updatedAt = Date.now();

    await document.save();

    res.json({
      success: true,
      document
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/documents/:id/version
// @desc    Upload a new version of a document
// @access  Private
router.post('/:id/version', protect, upload.single('file'), async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ message: 'Document not found' });
    }

    if (!hasEditPermission(document, req.user._id)) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(403).json({ message: 'Not authorized to edit this document' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Please upload a file' });
    }

    const newVersion = document.currentVersion + 1;
    const { changeDescription } = req.body;

    document.versions.push({
      version: newVersion,
      filePath: req.file.path,
      fileName: req.file.originalname,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      uploadedBy: req.user._id,
      changeDescription: changeDescription || ''
    });

    document.currentVersion = newVersion;
    document.updatedAt = Date.now();

    await document.save();

    res.json({
      success: true,
      document
    });
  } catch (error) {
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/documents/:id/share
// @desc    Share document with users (by email addresses)
// @access  Private
router.put('/:id/share', protect, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    const User = require('../models/User');

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Only creator can share the document
    if (document.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the document owner can share this document' });
    }

    const { sharedEmails } = req.body;

    // Convert email addresses to user IDs
    const sharedUserIds = [];

    if (sharedEmails && Array.isArray(sharedEmails)) {
      for (const email of sharedEmails) {
        if (email && email.trim()) {
          const user = await User.findOne({ email: email.trim().toLowerCase() });
          if (user) {
            // Don't add the owner to sharedWith
            if (user._id.toString() !== req.user._id.toString()) {
              sharedUserIds.push(user._id);
            }
          } else {
            return res.status(400).json({ 
              message: `User with email "${email}" not found`,
              invalidEmail: email
            });
          }
        }
      }
    }

    // Update sharedWith
    console.log('=== Updating Shared Users ===');
    console.log('Document ID:', req.params.id);
    console.log('Shared User IDs to save:', sharedUserIds.map(id => id.toString()));
    
    document.sharedWith = sharedUserIds;

    await document.save();
    
    // Verify what was saved
    const savedDoc = await Document.findById(req.params.id);
    console.log('Saved shared users:', savedDoc.sharedWith.map(p => p.toString()));

    // Populate for response
    const updatedDoc = await Document.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('sharedWith', 'name email')
      .populate('versions.uploadedBy', 'name email');

    res.json({
      success: true,
      message: 'Document shared successfully',
      document: updatedDoc
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/documents/:id
// @desc    Delete a document
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Only creator can delete
    if (document.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this document' });
    }

    // Delete all version files
    document.versions.forEach(version => {
      if (fs.existsSync(version.filePath)) {
        fs.unlinkSync(version.filePath);
      }
    });

    await document.deleteOne();

    res.json({
      success: true,
      message: 'Document deleted successfully'
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/documents/:id/download/:version
// @desc    Download a document version
// @access  Private
router.get('/:id/download/:version', protect, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);
    const version = parseInt(req.params.version);

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Strict permission check - user must be authenticated and have permission
    if (!hasAccess(document, req.user._id)) {
      return res.status(403).json({ 
        message: 'Not authorized to download this document. You do not have view permission.' 
      });
    }

    const versionData = document.versions.find(v => v.version === version);
    if (!versionData) {
      return res.status(404).json({ message: 'Version not found' });
    }

    if (!fs.existsSync(versionData.filePath)) {
      return res.status(404).json({ message: 'File not found on server' });
    }

    // Set appropriate headers for download
    res.setHeader('Content-Disposition', `attachment; filename="${versionData.fileName}"`);
    res.setHeader('Content-Type', versionData.mimeType || 'application/octet-stream');
    
    res.download(versionData.filePath, versionData.fileName);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

