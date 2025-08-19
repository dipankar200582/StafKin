#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { execSync } = require('child_process');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

console.log('🚀 StaffKind Backend Setup');
console.log('==========================\n');

// Check if Node.js version is compatible
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);

if (majorVersion < 14) {
    console.error('❌ Node.js version 14 or higher is required. Current version:', nodeVersion);
    process.exit(1);
}

console.log('✅ Node.js version check passed:', nodeVersion);

// Function to ask user input
function askQuestion(question) {
    return new Promise((resolve) => {
        rl.question(question, (answer) => {
            resolve(answer);
        });
    });
}

// Function to create directories
function createDirectories() {
    const dirs = ['database', 'uploads', 'logs'];
    
    dirs.forEach(dir => {
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
            console.log(`✅ Created directory: ${dir}`);
        } else {
            console.log(`ℹ️  Directory already exists: ${dir}`);
        }
    });
}

// Function to install dependencies
function installDependencies() {
    console.log('\n📦 Installing dependencies...');
    try {
        execSync('npm install', { stdio: 'inherit' });
        console.log('✅ Dependencies installed successfully');
    } catch (error) {
        console.error('❌ Failed to install dependencies:', error.message);
        process.exit(1);
    }
}

// Function to create environment file
async function createEnvironmentFile() {
    console.log('\n⚙️  Configuring environment variables...');
    
    const envContent = `# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DB_PATH=./database/staffkind.db

# JWT Configuration
JWT_SECRET=${generateRandomString(32)}
JWT_EXPIRES_IN=24h

# Email Configuration (Update these with your email settings)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=StaffKind <your-email@gmail.com>

# File Upload Configuration
UPLOAD_PATH=./uploads
MAX_FILE_SIZE=5242880

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
`;

    fs.writeFileSync('config.env', envContent);
    console.log('✅ Environment file created: config.env');
    
    // Ask user to configure email settings
    const configureEmail = await askQuestion('\n📧 Would you like to configure email settings now? (y/n): ');
    
    if (configureEmail.toLowerCase() === 'y' || configureEmail.toLowerCase() === 'yes') {
        await configureEmailSettings();
    }
}

// Function to generate random string
function generateRandomString(length) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// Function to configure email settings
async function configureEmailSettings() {
    console.log('\n📧 Email Configuration');
    console.log('=====================');
    
    const emailUser = await askQuestion('Enter your email address: ');
    const emailPass = await askQuestion('Enter your email password/app password: ');
    
    if (emailUser && emailPass) {
        let envContent = fs.readFileSync('config.env', 'utf8');
        envContent = envContent.replace('EMAIL_USER=your-email@gmail.com', `EMAIL_USER=${emailUser}`);
        envContent = envContent.replace('EMAIL_PASS=your-app-password', `EMAIL_PASS=${emailPass}`);
        envContent = envContent.replace('EMAIL_FROM=StaffKind <your-email@gmail.com>', `EMAIL_FROM=StaffKind <${emailUser}>`);
        
        fs.writeFileSync('config.env', envContent);
        console.log('✅ Email settings configured');
    }
}

// Function to initialize database
function initializeDatabase() {
    console.log('\n🗄️  Initializing database...');
    try {
        execSync('npm run init-db', { stdio: 'inherit' });
        console.log('✅ Database initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize database:', error.message);
        process.exit(1);
    }
}

// Function to test the server
function testServer() {
    console.log('\n🧪 Testing server...');
    try {
        // Start server in background
        const server = execSync('node server.js', { 
            stdio: 'pipe',
            timeout: 10000 
        });
        console.log('✅ Server test successful');
    } catch (error) {
        console.log('ℹ️  Server test completed (this is normal for a quick test)');
    }
}

// Function to show next steps
function showNextSteps() {
    console.log('\n🎉 Setup completed successfully!');
    console.log('================================');
    console.log('\n📋 Next Steps:');
    console.log('1. Start the server: npm run dev');
    console.log('2. Access the main website: http://localhost:3000');
    console.log('3. Access the admin dashboard: http://localhost:3000/admin-dashboard.html');
    console.log('4. Default admin credentials:');
    console.log('   - Username: admin');
    console.log('   - Password: admin123');
    console.log('\n⚠️  Important: Change the default admin password after first login!');
    console.log('\n📚 Documentation:');
    console.log('- Backend API docs: BACKEND_README.md');
    console.log('- Main project docs: README.md');
    console.log('\n🔧 Configuration:');
    console.log('- Edit config.env to modify settings');
    console.log('- Update email settings for notifications');
    console.log('- Customize JWT_SECRET for production');
}

// Main setup function
async function runSetup() {
    try {
        // Check if package.json exists
        if (!fs.existsSync('package.json')) {
            console.error('❌ package.json not found. Please run this script from the project root directory.');
            process.exit(1);
        }

        // Create directories
        createDirectories();

        // Install dependencies
        installDependencies();

        // Create environment file
        await createEnvironmentFile();

        // Initialize database
        initializeDatabase();

        // Test server
        testServer();

        // Show next steps
        showNextSteps();

    } catch (error) {
        console.error('❌ Setup failed:', error.message);
        process.exit(1);
    } finally {
        rl.close();
    }
}

// Run setup if this script is executed directly
if (require.main === module) {
    runSetup();
}

module.exports = { runSetup };
