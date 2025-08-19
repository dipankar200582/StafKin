# StaffKind Backend API

A complete Node.js/Express backend API for the StaffKind recruitment system with job application management, admin dashboard, and email notifications.

## 🚀 Features

### Core Functionality
- **Job Application Management**: Submit, track, and manage job applications
- **Admin Dashboard**: Complete admin interface for application management
- **Email Notifications**: Automated email confirmations and status updates
- **File Upload**: Resume/CV upload with validation
- **Authentication**: JWT-based admin authentication
- **Database**: SQLite database with proper relationships
- **API Security**: Rate limiting, input validation, and error handling

### Application Management
- Submit new job applications with file uploads
- Track application status with unique IDs
- View application history and status updates
- Export applications to CSV format
- Advanced filtering and search capabilities

### Admin Features
- Dashboard with statistics and analytics
- Application review and status management
- User management for admin accounts
- Email notifications for status changes
- Comprehensive reporting

## 📋 Prerequisites

- Node.js (v14 or higher)
- npm or yarn package manager

## 🛠️ Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd staffkind-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp config.env.example config.env
   ```
   
   Edit `config.env` with your configuration:
   ```env
   # Server Configuration
   PORT=3000
   NODE_ENV=development
   
   # Database Configuration
   DB_PATH=./database/staffkind.db
   
   # JWT Configuration
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_EXPIRES_IN=24h
   
   # Email Configuration (Gmail example)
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
   ```

4. **Initialize the database**
   ```bash
   npm run init-db
   ```

5. **Start the server**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

## 📊 Database Schema

### Applications Table
```sql
CREATE TABLE applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id TEXT UNIQUE NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    education TEXT NOT NULL,
    experience INTEGER NOT NULL,
    resume_path TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Admin Users Table
```sql
CREATE TABLE admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'admin',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### Status History Table
```sql
CREATE TABLE status_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL,
    status TEXT NOT NULL,
    notes TEXT,
    changed_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES applications (id),
    FOREIGN KEY (changed_by) REFERENCES admin_users (id)
);
```

## 🔌 API Endpoints

### Public Endpoints

#### Submit Application
```http
POST /api/applications
Content-Type: multipart/form-data

{
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "phone": "+91 98765 43210",
    "city": "Mumbai",
    "state": "Maharashtra",
    "education": "Bachelor's Degree",
    "experience": 3,
    "resume": [file]
}
```

#### Check Application Status
```http
GET /api/applications/status/:applicationId
```

#### Health Check
```http
GET /api/health
```

### Admin Endpoints (Require Authentication)

#### Authentication
```http
POST /api/auth/login
Content-Type: application/json

{
    "username": "admin",
    "password": "admin123"
}
```

#### Get Dashboard Statistics
```http
GET /api/admin/dashboard
Authorization: Bearer <token>
```

#### Get All Applications
```http
GET /api/admin/applications?page=1&limit=20&status=pending&search=john
Authorization: Bearer <token>
```

#### Update Application Status
```http
PATCH /api/admin/applications/:id/status
Authorization: Bearer <token>
Content-Type: application/json

{
    "status": "shortlisted",
    "notes": "Candidate meets requirements"
}
```

#### Export Applications
```http
GET /api/admin/export?status=all&dateFrom=2024-01-01&dateTo=2024-12-31
Authorization: Bearer <token>
```

## 🔐 Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```http
Authorization: Bearer <your-jwt-token>
```

### Default Admin Credentials
- **Username**: admin
- **Password**: admin123
- **Role**: super_admin

⚠️ **Important**: Change the default password after first login!

## 📧 Email Configuration

### Gmail Setup
1. Enable 2-factor authentication on your Gmail account
2. Generate an App Password
3. Use the App Password in your `config.env` file

### Email Templates
The system includes professional email templates for:
- Application confirmation
- Status updates (reviewing, shortlisted, rejected, hired)

## 🛡️ Security Features

- **Rate Limiting**: Prevents abuse with configurable limits
- **Input Validation**: Comprehensive validation for all inputs
- **File Upload Security**: File type and size validation
- **CORS Protection**: Configured for specific origins
- **Helmet**: Security headers for Express
- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt for secure password storage

## 📁 File Structure

```
staffkind-backend/
├── config/
│   └── database.js          # Database configuration
├── middleware/
│   ├── auth.js              # Authentication middleware
│   ├── errorHandler.js      # Error handling
│   └── notFound.js          # 404 handler
├── routes/
│   ├── applications.js      # Application routes
│   ├── admin.js             # Admin routes
│   └── auth.js              # Authentication routes
├── scripts/
│   └── init-database.js     # Database initialization
├── utils/
│   └── emailService.js      # Email functionality
├── uploads/                 # File upload directory
├── database/                # SQLite database files
├── server.js                # Main server file
├── package.json             # Dependencies
└── config.env               # Environment variables
```

## 🚀 Deployment

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

### Environment Variables for Production
- Set `NODE_ENV=production`
- Use a strong `JWT_SECRET`
- Configure proper email settings
- Set appropriate rate limiting values

## 📈 Monitoring and Logging

The API includes comprehensive error logging and monitoring:
- Request/response logging
- Error tracking with stack traces
- Database query logging
- Email delivery status

## 🔧 Customization

### Adding New Fields
1. Update the database schema
2. Modify validation rules
3. Update API endpoints
4. Update email templates

### Custom Email Templates
Edit the templates in `utils/emailService.js` to match your branding.

### Status Workflow
Modify the status flow in the admin routes to match your recruitment process.

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Ensure the database directory exists
   - Check file permissions

2. **Email Not Sending**
   - Verify email credentials in config.env
   - Check SMTP settings
   - Ensure 2FA is enabled for Gmail

3. **File Upload Issues**
   - Check upload directory permissions
   - Verify file size limits
   - Ensure proper file types

4. **Authentication Errors**
   - Verify JWT_SECRET is set
   - Check token expiration
   - Ensure proper Authorization header

## 📞 Support

For support and questions:
- Email: info@staffkind.com
- Phone: +91 98765 43210

## 📄 License

This project is licensed under the MIT License.

---

**StaffKind Backend API** - Powering your recruitment process with modern technology.
