const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { body, validationResult } = require('express-validator');
const { runQuery, getRow, getAll } = require('../config/database');
const { sendApplicationEmail } = require('../utils/emailService');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = process.env.UPLOAD_PATH || './uploads';
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 // 5MB
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = /pdf|doc|docx/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only PDF, DOC, and DOCX files are allowed'));
        }
    }
});

// Validation middleware
const validateApplication = [
    body('firstName').trim().isLength({ min: 2, max: 50 }).withMessage('First name must be between 2 and 50 characters'),
    body('lastName').trim().isLength({ min: 2, max: 50 }).withMessage('Last name must be between 2 and 50 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email address'),
    body('phone').matches(/^[0-9+\-\s()]+$/).withMessage('Please provide a valid phone number'),
    body('city').trim().isLength({ min: 2, max: 100 }).withMessage('City must be between 2 and 100 characters'),
    body('state').trim().isLength({ min: 2, max: 100 }).withMessage('State must be between 2 and 100 characters'),
    body('education').trim().isLength({ min: 2, max: 200 }).withMessage('Education must be between 2 and 200 characters'),
    body('experience').isInt({ min: 0, max: 50 }).withMessage('Experience must be between 0 and 50 years')
];

// Submit new application
router.post('/', upload.single('resume'), validateApplication, async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: errors.array()
            });
        }

        const {
            firstName,
            lastName,
            email,
            phone,
            city,
            state,
            education,
            experience
        } = req.body;

        // Generate unique application ID
        const applicationId = 'SK' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();

        // Handle resume upload
        let resumePath = null;
        if (req.file) {
            resumePath = req.file.path;
        }

        // Insert application into database
        const result = await runQuery(
            `INSERT INTO applications (
                application_id, first_name, last_name, email, phone, 
                city, state, education, experience, resume_path
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [applicationId, firstName, lastName, email, phone, city, state, education, experience, resumePath]
        );

        // Add status history entry
        await runQuery(
            'INSERT INTO status_history (application_id, status, notes) VALUES (?, ?, ?)',
            [result.id, 'pending', 'Application submitted successfully']
        );

        // Send confirmation email
        try {
            await sendApplicationEmail(email, applicationId, `${firstName} ${lastName}`);
        } catch (emailError) {
            console.error('Email sending failed:', emailError);
            // Don't fail the application submission if email fails
        }

        res.status(201).json({
            success: true,
            message: 'Application submitted successfully',
            data: {
                applicationId,
                id: result.id
            }
        });

    } catch (error) {
        console.error('Application submission error:', error);
        
        // Clean up uploaded file if database insertion failed
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        res.status(500).json({
            success: false,
            error: 'Failed to submit application. Please try again.'
        });
    }
});

// Get application status by application ID
router.get('/status/:applicationId', async (req, res) => {
    try {
        const { applicationId } = req.params;

        const application = await getRow(
            `SELECT 
                a.id, a.application_id, a.first_name, a.last_name, 
                a.email, a.status, a.created_at,
                sh.status as latest_status, sh.notes, sh.created_at as status_updated_at
            FROM applications a
            LEFT JOIN status_history sh ON a.id = sh.application_id
            WHERE a.application_id = ?
            ORDER BY sh.created_at DESC
            LIMIT 1`,
            [applicationId]
        );

        if (!application) {
            return res.status(404).json({
                success: false,
                error: 'Application not found'
            });
        }

        res.json({
            success: true,
            data: {
                applicationId: application.application_id,
                name: `${application.first_name} ${application.last_name}`,
                email: application.email,
                status: application.status,
                submittedAt: application.created_at,
                lastUpdate: application.status_updated_at,
                notes: application.notes
            }
        });

    } catch (error) {
        console.error('Status check error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to check application status'
        });
    }
});

// Get all applications (admin only)
router.get('/', async (req, res) => {
    try {
        const { page = 1, limit = 10, status, search } = req.query;
        const offset = (page - 1) * limit;

        let whereClause = '';
        let params = [];

        if (status && status !== 'all') {
            whereClause += ' WHERE a.status = ?';
            params.push(status);
        }

        if (search) {
            const searchClause = ' WHERE a.first_name LIKE ? OR a.last_name LIKE ? OR a.email LIKE ? OR a.application_id LIKE ?';
            if (whereClause) {
                whereClause += ' AND (a.first_name LIKE ? OR a.last_name LIKE ? OR a.email LIKE ? OR a.application_id LIKE ?)';
            } else {
                whereClause = searchClause;
            }
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm);
        }

        // Get total count
        const countResult = await getRow(
            `SELECT COUNT(*) as total FROM applications a${whereClause}`,
            params
        );

        // Get applications with pagination
        const applications = await getAll(
            `SELECT 
                a.id, a.application_id, a.first_name, a.last_name, 
                a.email, a.phone, a.city, a.state, a.education, 
                a.experience, a.status, a.created_at
            FROM applications a${whereClause}
            ORDER BY a.created_at DESC
            LIMIT ? OFFSET ?`,
            [...params, parseInt(limit), offset]
        );

        res.json({
            success: true,
            data: applications,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(countResult.total / limit),
                totalItems: countResult.total,
                itemsPerPage: parseInt(limit)
            }
        });

    } catch (error) {
        console.error('Get applications error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch applications'
        });
    }
});

// Get single application by ID (admin only)
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const application = await getRow(
            `SELECT 
                a.*, 
                sh.status as latest_status, sh.notes, sh.created_at as status_updated_at
            FROM applications a
            LEFT JOIN status_history sh ON a.id = sh.application_id
            WHERE a.id = ?
            ORDER BY sh.created_at DESC
            LIMIT 1`,
            [id]
        );

        if (!application) {
            return res.status(404).json({
                success: false,
                error: 'Application not found'
            });
        }

        // Get status history
        const statusHistory = await getAll(
            'SELECT status, notes, created_at FROM status_history WHERE application_id = ? ORDER BY created_at DESC',
            [id]
        );

        res.json({
            success: true,
            data: {
                ...application,
                statusHistory
            }
        });

    } catch (error) {
        console.error('Get application error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch application'
        });
    }
});

// Update application status (admin only)
router.patch('/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status, notes } = req.body;

        if (!status) {
            return res.status(400).json({
                success: false,
                error: 'Status is required'
            });
        }

        const validStatuses = ['pending', 'reviewing', 'shortlisted', 'rejected', 'hired'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid status'
            });
        }

        // Update application status
        await runQuery(
            'UPDATE applications SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [status, id]
        );

        // Add status history entry
        await runQuery(
            'INSERT INTO status_history (application_id, status, notes) VALUES (?, ?, ?)',
            [id, status, notes || '']
        );

        res.json({
            success: true,
            message: 'Application status updated successfully'
        });

    } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update application status'
        });
    }
});

module.exports = router;
