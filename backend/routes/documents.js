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

// Helper function to check permissions
const hasViewPermission = (document, userId) => {
  if (!document || !userId) {
    console.log('hasViewPermission: Missing document or userId');
    return false;
  }
  
  const creatorId = getUserId(document.createdBy);
  const currentUserId = userId.toString ? userId.toString() : String(userId);
  
  console.log('Permission check - Creator ID:', creatorId, 'Current User ID:', currentUserId);
  
  // Check if user is the creator
  if (creatorId === currentUserId) {
    console.log('User is the creator - access granted');
    return true;
  }
  
  // Check view permissions
  const hasView = document.permissions.view && document.permissions.view.some(perm => {
    const permId = getUserId(perm);
    const matches = permId === currentUserId;
    if (matches) console.log('User has view permission');
    return matches;
  });
  
  // Check edit permissions (edit implies view)
  const hasEdit = document.permissions.edit && document.permissions.edit.some(perm => {
    const permId = getUserId(perm);
    const matches = permId === currentUserId;
    if (matches) console.log('User has edit permission');
    return matches;
  });
  
  const result = hasView || hasEdit;
  console.log('Final permission result:', result);
  return result;
};

const hasEditPermission = (document, userId) => {
  const creatorId = getUserId(document.createdBy);
  const currentUserId = userId.toString();
  
  if (creatorId === currentUserId) {
    return true;
  }
  
  // Check edit permissions
  return document.permissions.edit.some(perm => {
    const permId = getUserId(perm);
    return permId === currentUserId;
  });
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
    console.log('GET /api/documents - User:', req.user._id);
    const { search, tag, category } = req.query;
    let query = {};

    // Build query based on permissions
    query.$or = [
      { createdBy: req.user._id },
      { 'permissions.view': req.user._id },
      { 'permissions.edit': req.user._id }
    ];

    // Add search filter
    if (search) {
      query.$and = [
        { $text: { $search: search } }
      ];
    }

    // Add tag filter
    if (tag) {
      query.tags = tag;
    }

    // Add category filter
    if (category) {
      query.category = category;
    }

    const documents = await Document.find(query)
      .populate('createdBy', 'name email')
      .populate('versions.uploadedBy', 'name email')
      .sort({ updatedAt: -1 });

    console.log(`Found ${documents.length} documents for user ${req.user._id}`);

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

    // Get user ID as string for comparison
    const userId = req.user._id.toString();
    const creatorId = document.createdBy.toString();

    // Debug logging
    console.log('=== Permission Check ===');
    console.log('Document ID:', req.params.id);
    console.log('Current user ID:', userId);
    console.log('Document creator ID:', creatorId);
    console.log('Is creator?', userId === creatorId);
    console.log('Permissions view:', document.permissions.view);
    console.log('Permissions edit:', document.permissions.edit);

    // Check if user is the creator (simple string comparison)
    if (userId === creatorId) {
      console.log('✓ User is creator - access granted');
    } else {
      // Check permissions arrays
      const hasViewPerm = document.permissions.view.some(p => p.toString() === userId);
      const hasEditPerm = document.permissions.edit.some(p => p.toString() === userId);
      console.log('Has view permission?', hasViewPerm);
      console.log('Has edit permission?', hasEditPerm);
      
      if (!hasViewPerm && !hasEditPerm) {
        console.log('✗ Permission denied');
        return res.status(403).json({ 
          message: 'Not authorized to view this document',
          debug: {
            userId: userId,
            creatorId: creatorId,
            isCreator: userId === creatorId
          }
        });
      }
      console.log('✓ User has permission - access granted');
    }

    // Now populate for response
    document = await Document.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('permissions.view', 'name email')
      .populate('permissions.edit', 'name email')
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

// @route   PUT /api/documents/:id/permissions
// @desc    Update document permissions
// @access  Private
router.put('/:id/permissions', protect, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id);

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Only creator can update permissions
    if (document.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the document creator can update permissions' });
    }

    const { view, edit } = req.body;

    if (view) {
      document.permissions.view = view;
    }
    if (edit) {
      document.permissions.edit = edit;
    }

    await document.save();

    res.json({
      success: true,
      document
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

    if (!hasViewPermission(document, req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to download this document' });
    }

    const versionData = document.versions.find(v => v.version === version);
    if (!versionData) {
      return res.status(404).json({ message: 'Version not found' });
    }

    if (!fs.existsSync(versionData.filePath)) {
      return res.status(404).json({ message: 'File not found' });
    }

    res.download(versionData.filePath, versionData.fileName);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

