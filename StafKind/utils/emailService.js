const nodemailer = require('nodemailer');

// Create transporter
const createTransporter = () => {
    return nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT,
        secure: false, // true for 465, false for other ports
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });
};

// Send application confirmation email
const sendApplicationEmail = async (email, applicationId, fullName) => {
    try {
        const transporter = createTransporter();

        const mailOptions = {
            from: process.env.EMAIL_FROM,
            to: email,
            subject: 'Application Submitted Successfully - StaffKind',
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>Application Confirmation - StaffKind</title>
                    <style>
                        body {
                            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                            line-height: 1.6;
                            color: #333;
                            max-width: 600px;
                            margin: 0 auto;
                            padding: 20px;
                            background-color: #f4f4f4;
                        }
                        .container {
                            background-color: #ffffff;
                            padding: 30px;
                            border-radius: 10px;
                            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                        }
                        .header {
                            text-align: center;
                            margin-bottom: 30px;
                            padding-bottom: 20px;
                            border-bottom: 2px solid #2563eb;
                        }
                        .logo {
                            font-size: 24px;
                            font-weight: bold;
                            color: #2563eb;
                            margin-bottom: 10px;
                        }
                        .application-id {
                            background-color: #f0f9ff;
                            border: 1px solid #2563eb;
                            border-radius: 5px;
                            padding: 15px;
                            margin: 20px 0;
                            text-align: center;
                        }
                        .application-id strong {
                            color: #2563eb;
                            font-size: 18px;
                        }
                        .info-box {
                            background-color: #f8fafc;
                            border-left: 4px solid #2563eb;
                            padding: 15px;
                            margin: 20px 0;
                        }
                        .next-steps {
                            background-color: #f0fdf4;
                            border: 1px solid #16a34a;
                            border-radius: 5px;
                            padding: 20px;
                            margin: 20px 0;
                        }
                        .next-steps h3 {
                            color: #16a34a;
                            margin-top: 0;
                        }
                        .contact-info {
                            background-color: #fef3c7;
                            border: 1px solid #f59e0b;
                            border-radius: 5px;
                            padding: 15px;
                            margin: 20px 0;
                        }
                        .footer {
                            text-align: center;
                            margin-top: 30px;
                            padding-top: 20px;
                            border-top: 1px solid #e5e7eb;
                            color: #6b7280;
                            font-size: 14px;
                        }
                        .btn {
                            display: inline-block;
                            background-color: #2563eb;
                            color: white;
                            padding: 12px 24px;
                            text-decoration: none;
                            border-radius: 5px;
                            margin: 10px 0;
                        }
                        .btn:hover {
                            background-color: #1d4ed8;
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <div class="logo">StaffKind</div>
                            <h1 style="color: #2563eb; margin: 0;">Application Confirmation</h1>
                        </div>

                        <p>Dear <strong>${fullName}</strong>,</p>

                        <p>Thank you for submitting your application to StaffKind! We have successfully received your application and it is now under review.</p>

                        <div class="application-id">
                            <strong>Application ID: ${applicationId}</strong>
                        </div>

                        <div class="info-box">
                            <h3 style="margin-top: 0; color: #2563eb;">What happens next?</h3>
                            <ul>
                                <li>Our recruitment team will review your application within 2-3 business days</li>
                                <li>You will receive an email update regarding the status of your application</li>
                                <li>If shortlisted, we will contact you for the next steps in the hiring process</li>
                            </ul>
                        </div>

                        <div class="next-steps">
                            <h3>Next Steps</h3>
                            <ol>
                                <li><strong>Application Review:</strong> Our team will carefully review your qualifications and experience</li>
                                <li><strong>Status Update:</strong> You'll receive an email with your application status</li>
                                <li><strong>Interview Process:</strong> If selected, we'll schedule an interview</li>
                                <li><strong>Final Decision:</strong> We'll notify you of the final hiring decision</li>
                            </ol>
                        </div>

                        <div class="contact-info">
                            <h3 style="margin-top: 0; color: #f59e0b;">Need to check your application status?</h3>
                            <p>You can check your application status anytime by visiting our website and using your Application ID: <strong>${applicationId}</strong></p>
                            <a href="http://localhost:3000" class="btn">Check Application Status</a>
                        </div>

                        <div class="contact-info">
                            <h3 style="margin-top: 0; color: #f59e0b;">Have questions?</h3>
                            <p>If you have any questions about your application, please don't hesitate to contact us:</p>
                            <ul>
                                <li><strong>Email:</strong> info@staffkind.com</li>
                                <li><strong>Phone:</strong> +91 98765 43210</li>
                                <li><strong>Hours:</strong> Monday - Friday, 9:00 AM - 6:00 PM IST</li>
                            </ul>
                        </div>

                        <p>We appreciate your interest in joining the StaffKind team and look forward to potentially working with you!</p>

                        <p>Best regards,<br>
                        <strong>The StaffKind Recruitment Team</strong></p>

                        <div class="footer">
                            <p>This is an automated email. Please do not reply to this message.</p>
                            <p>&copy; 2024 StaffKind. All rights reserved.</p>
                        </div>
                    </div>
                </body>
                </html>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Application confirmation email sent:', info.messageId);
        return info;

    } catch (error) {
        console.error('Email sending failed:', error);
        throw error;
    }
};

// Send status update email
const sendStatusUpdateEmail = async (email, applicationId, fullName, status, notes = '') => {
    try {
        const transporter = createTransporter();

        const statusMessages = {
            'reviewing': 'Your application is currently under review by our recruitment team.',
            'shortlisted': 'Congratulations! Your application has been shortlisted for the next round.',
            'rejected': 'Thank you for your interest. Unfortunately, we are unable to proceed with your application at this time.',
            'hired': 'Congratulations! We are pleased to offer you a position with StaffKind!'
        };

        const statusColors = {
            'reviewing': '#f59e0b',
            'shortlisted': '#16a34a',
            'rejected': '#dc2626',
            'hired': '#16a34a'
        };

        const mailOptions = {
            from: process.env.EMAIL_FROM,
            to: email,
            subject: `Application Status Update - ${status.toUpperCase()} - StaffKind`,
            html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>Application Status Update - StaffKind</title>
                    <style>
                        body {
                            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                            line-height: 1.6;
                            color: #333;
                            max-width: 600px;
                            margin: 0 auto;
                            padding: 20px;
                            background-color: #f4f4f4;
                        }
                        .container {
                            background-color: #ffffff;
                            padding: 30px;
                            border-radius: 10px;
                            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                        }
                        .header {
                            text-align: center;
                            margin-bottom: 30px;
                            padding-bottom: 20px;
                            border-bottom: 2px solid #2563eb;
                        }
                        .logo {
                            font-size: 24px;
                            font-weight: bold;
                            color: #2563eb;
                            margin-bottom: 10px;
                        }
                        .status-box {
                            background-color: #f0f9ff;
                            border: 2px solid ${statusColors[status]};
                            border-radius: 5px;
                            padding: 20px;
                            margin: 20px 0;
                            text-align: center;
                        }
                        .status {
                            font-size: 24px;
                            font-weight: bold;
                            color: ${statusColors[status]};
                            text-transform: uppercase;
                            margin-bottom: 10px;
                        }
                        .application-id {
                            background-color: #f8fafc;
                            border: 1px solid #e5e7eb;
                            border-radius: 5px;
                            padding: 15px;
                            margin: 20px 0;
                            text-align: center;
                        }
                        .notes {
                            background-color: #fef3c7;
                            border: 1px solid #f59e0b;
                            border-radius: 5px;
                            padding: 15px;
                            margin: 20px 0;
                        }
                        .footer {
                            text-align: center;
                            margin-top: 30px;
                            padding-top: 20px;
                            border-top: 1px solid #e5e7eb;
                            color: #6b7280;
                            font-size: 14px;
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <div class="logo">StaffKind</div>
                            <h1 style="color: #2563eb; margin: 0;">Application Status Update</h1>
                        </div>

                        <p>Dear <strong>${fullName}</strong>,</p>

                        <div class="status-box">
                            <div class="status">${status.toUpperCase()}</div>
                            <p>${statusMessages[status]}</p>
                        </div>

                        <div class="application-id">
                            <strong>Application ID: ${applicationId}</strong>
                        </div>

                        ${notes ? `
                        <div class="notes">
                            <h3 style="margin-top: 0; color: #f59e0b;">Additional Notes:</h3>
                            <p>${notes}</p>
                        </div>
                        ` : ''}

                        <p>If you have any questions about this update, please contact us:</p>
                        <ul>
                            <li><strong>Email:</strong> info@staffkind.com</li>
                            <li><strong>Phone:</strong> +91 98765 43210</li>
                        </ul>

                        <p>Thank you for your interest in StaffKind!</p>

                        <p>Best regards,<br>
                        <strong>The StaffKind Recruitment Team</strong></p>

                        <div class="footer">
                            <p>This is an automated email. Please do not reply to this message.</p>
                            <p>&copy; 2024 StaffKind. All rights reserved.</p>
                        </div>
                    </div>
                </body>
                </html>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Status update email sent:', info.messageId);
        return info;

    } catch (error) {
        console.error('Status update email sending failed:', error);
        throw error;
    }
};

module.exports = {
    sendApplicationEmail,
    sendStatusUpdateEmail
};
