const express = require('express');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const { protect, authorize } = require('../middleware/auth');
const { runQuery, getRow, getAll } = require('../config/database');

const router = express.Router();

// Protect all admin routes
router.use(protect);
router.use(authorize('admin', 'super_admin'));

// Get dashboard statistics
router.get('/dashboard', async (req, res) => {
    try {
        // Get total applications
        const totalApps = await getRow('SELECT COUNT(*) as total FROM applications');
        
        // Get applications by status
        const statusStats = await getAll(
            'SELECT status, COUNT(*) as count FROM applications GROUP BY status'
        );
        
        // Get recent applications (last 7 days)
        const recentApps = await getAll(
            `SELECT COUNT(*) as count FROM applications 
             WHERE created_at >= datetime('now', '-7 days')`
        );
        
        // Get applications by state
        const stateStats = await getAll(
            'SELECT state, COUNT(*) as count FROM applications GROUP BY state ORDER BY count DESC LIMIT 5'
        );

        // Get monthly applications for the last 6 months
        const monthlyStats = await getAll(
            `SELECT 
                strftime('%Y-%m', created_at) as month,
                COUNT(*) as count
             FROM applications 
             WHERE created_at >= datetime('now', '-6 months')
             GROUP BY month
             ORDER BY month DESC`
        );

        res.json({
            success: true,
            data: {
                totalApplications: totalApps.total,
                statusBreakdown: statusStats,
                recentApplications: recentApps[0].count,
                topStates: stateStats,
                monthlyTrend: monthlyStats
            }
        });

    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch dashboard data'
        });
    }
});

// Get all applications with advanced filtering
router.get('/applications', async (req, res) => {
    try {
        const { 
            page = 1, 
            limit = 20, 
            status, 
            search, 
            state, 
            dateFrom, 
            dateTo,
            sortBy = 'created_at',
            sortOrder = 'DESC'
        } = req.query;

        const offset = (page - 1) * limit;
        let whereConditions = [];
        let params = [];

        // Status filter
        if (status && status !== 'all') {
            whereConditions.push('a.status = ?');
            params.push(status);
        }

        // State filter
        if (state) {
            whereConditions.push('a.state = ?');
            params.push(state);
        }

        // Date range filter
        if (dateFrom) {
            whereConditions.push('a.created_at >= ?');
            params.push(dateFrom);
        }
        if (dateTo) {
            whereConditions.push('a.created_at <= ?');
            params.push(dateTo + ' 23:59:59');
        }

        // Search filter
        if (search) {
            whereConditions.push('(a.first_name LIKE ? OR a.last_name LIKE ? OR a.email LIKE ? OR a.application_id LIKE ?)');
            const searchTerm = `%${search}%`;
            params.push(searchTerm, searchTerm, searchTerm, searchTerm);
        }

        const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';

        // Validate sort parameters
        const allowedSortFields = ['created_at', 'first_name', 'last_name', 'email', 'status', 'state'];
        const allowedSortOrders = ['ASC', 'DESC'];
        
        const finalSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
        const finalSortOrder = allowedSortOrders.includes(sortOrder.toUpperCase()) ? sortOrder.toUpperCase() : 'DESC';

        // Get total count
        const countResult = await getRow(
            `SELECT COUNT(*) as total FROM applications a ${whereClause}`,
            params
        );

        // Get applications with pagination
        const applications = await getAll(
            `SELECT 
                a.id, a.application_id, a.first_name, a.last_name, 
                a.email, a.phone, a.city, a.state, a.education, 
                a.experience, a.status, a.created_at,
                (SELECT COUNT(*) FROM status_history sh WHERE sh.application_id = a.id) as status_updates
            FROM applications a 
            ${whereClause}
            ORDER BY a.${finalSortBy} ${finalSortOrder}
            LIMIT ? OFFSET ?`,
            [...params, parseInt(limit), offset]
        );

        // Get available states for filter
        const states = await getAll('SELECT DISTINCT state FROM applications ORDER BY state');

        res.json({
            success: true,
            data: applications,
            filters: {
                availableStates: states.map(s => s.state)
            },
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

// Update application status with notes
router.patch('/applications/:id/status', [
    body('status').isIn(['pending', 'reviewing', 'shortlisted', 'rejected', 'hired']).withMessage('Invalid status'),
    body('notes').optional().isLength({ max: 500 }).withMessage('Notes must be less than 500 characters')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                error: 'Validation failed',
                details: errors.array()
            });
        }

        const { id } = req.params;
        const { status, notes } = req.body;

        // Check if application exists
        const application = await getRow('SELECT * FROM applications WHERE id = ?', [id]);
        if (!application) {
            return res.status(404).json({
                success: false,
                error: 'Application not found'
            });
        }

        // Update application status
        await runQuery(
            'UPDATE applications SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
            [status, id]
        );

        // Add status history entry
        await runQuery(
            'INSERT INTO status_history (application_id, status, notes, changed_by) VALUES (?, ?, ?, ?)',
            [id, status, notes || '', req.user.id]
        );

        res.json({
            success: true,
            message: 'Application status updated successfully',
            data: {
                id,
                status,
                notes,
                updatedBy: req.user.username,
                updatedAt: new Date().toISOString()
            }
        });

    } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update application status'
        });
    }
});

// Export applications to CSV
router.get('/export', async (req, res) => {
    try {
        const { status, dateFrom, dateTo } = req.query;

        let whereConditions = [];
        let params = [];

        if (status && status !== 'all') {
            whereConditions.push('status = ?');
            params.push(status);
        }

        if (dateFrom) {
            whereConditions.push('created_at >= ?');
            params.push(dateFrom);
        }
        if (dateTo) {
            whereConditions.push('created_at <= ?');
            params.push(dateTo + ' 23:59:59');
        }

        const whereClause = whereConditions.length > 0 ? 'WHERE ' + whereConditions.join(' AND ') : '';

        const applications = await getAll(
            `SELECT 
                application_id, first_name, last_name, email, phone, 
                city, state, education, experience, status, created_at
            FROM applications 
            ${whereClause}
            ORDER BY created_at DESC`,
            params
        );

        // Generate CSV content
        const csvHeaders = [
            'Application ID', 'First Name', 'Last Name', 'Email', 'Phone',
            'City', 'State', 'Education', 'Experience', 'Status', 'Created At'
        ];

        const csvContent = [
            csvHeaders.join(','),
            ...applications.map(app => [
                app.application_id,
                `"${app.first_name}"`,
                `"${app.last_name}"`,
                app.email,
                app.phone,
                `"${app.city}"`,
                `"${app.state}"`,
                `"${app.education}"`,
                app.experience,
                app.status,
                app.created_at
            ].join(','))
        ].join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=applications-${new Date().toISOString().split('T')[0]}.csv`);
        res.send(csvContent);

    } catch (error) {
        console.error('Export error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to export applications'
        });
    }
});

// Get system statistics
router.get('/stats', async (req, res) => {
    try {
        // Application statistics
        const appStats = await getRow('SELECT COUNT(*) as total FROM applications');
        const pendingStats = await getRow("SELECT COUNT(*) as count FROM applications WHERE status = 'pending'");
        const hiredStats = await getRow("SELECT COUNT(*) as count FROM applications WHERE status = 'hired'");

        // Recent activity
        const recentActivity = await getAll(
            `SELECT 
                sh.status, sh.notes, sh.created_at,
                a.application_id, a.first_name, a.last_name
            FROM status_history sh
            JOIN applications a ON sh.application_id = a.id
            ORDER BY sh.created_at DESC
            LIMIT 10`
        );

        // Top performing states
        const topStates = await getAll(
            'SELECT state, COUNT(*) as count FROM applications GROUP BY state ORDER BY count DESC LIMIT 5'
        );

        res.json({
            success: true,
            data: {
                totalApplications: appStats.total,
                pendingApplications: pendingStats.count,
                hiredCandidates: hiredStats.count,
                recentActivity,
                topStates
            }
        });

    } catch (error) {
        console.error('Stats error:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch statistics'
        });
    }
});

module.exports = router;
