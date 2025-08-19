const bcrypt = require('bcryptjs');
const { initDatabase, runQuery } = require('../config/database');

const initializeDatabase = async () => {
    try {
        console.log('🚀 Initializing StaffKind database...');

        // Initialize database tables
        await initDatabase();
        console.log('✅ Database tables created successfully');

        // Check if default admin user exists
        const existingAdmin = await runQuery(
            'SELECT id FROM admin_users WHERE username = ?',
            ['admin']
        );

        if (!existingAdmin.changes) {
            // Create default admin user
            const salt = await bcrypt.genSalt(10);
            const passwordHash = await bcrypt.hash('admin123', salt);

            await runQuery(
                'INSERT INTO admin_users (username, email, password_hash, role) VALUES (?, ?, ?, ?)',
                ['admin', 'admin@staffkind.com', passwordHash, 'super_admin']
            );

            console.log('✅ Default admin user created');
            console.log('📧 Username: admin');
            console.log('🔑 Password: admin123');
            console.log('⚠️  Please change the default password after first login!');
        } else {
            console.log('ℹ️  Default admin user already exists');
        }

        console.log('🎉 Database initialization completed successfully!');
        console.log('📊 Database is ready to use');

    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        process.exit(1);
    }
};

// Run initialization if this script is executed directly
if (require.main === module) {
    initializeDatabase();
}

module.exports = { initializeDatabase };
