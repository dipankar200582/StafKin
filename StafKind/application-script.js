// Application Form JavaScript

let currentStep = 1;
const totalSteps = 3;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeForm();
    setupFileUploads();
    setupFormValidation();
});

// Initialize form functionality
function initializeForm() {
    updateProgress();
    updateStepDisplay();
}

// Update progress bar and step indicators
function updateProgress() {
    const progressFill = document.getElementById('progressFill');
    const progressPercentage = (currentStep / totalSteps) * 100;
    progressFill.style.width = progressPercentage + '%';

    // Update step indicators
    document.querySelectorAll('.step').forEach((step, index) => {
        const stepNumber = index + 1;
        step.classList.remove('active', 'completed');
        
        if (stepNumber === currentStep) {
            step.classList.add('active');
        } else if (stepNumber < currentStep) {
            step.classList.add('completed');
        }
    });
}

// Update step display
function updateStepDisplay() {
    document.querySelectorAll('.form-step').forEach((step, index) => {
        const stepNumber = index + 1;
        if (stepNumber === currentStep) {
            step.classList.add('active');
        } else {
            step.classList.remove('active');
        }
    });
}

// Navigate to next step
function nextStep() {
    if (validateCurrentStep()) {
        if (currentStep < totalSteps) {
            currentStep++;
            updateProgress();
            updateStepDisplay();
            
            // If moving to review step, populate review data
            if (currentStep === 3) {
                populateReviewData();
            }
        }
    }
}

// Navigate to previous step
function prevStep() {
    if (currentStep > 1) {
        currentStep--;
        updateProgress();
        updateStepDisplay();
    }
}

// Validate current step
function validateCurrentStep() {
    const currentStepElement = document.querySelector(`[data-step="${currentStep}"]`);
    const requiredFields = currentStepElement.querySelectorAll('[required]');
    let isValid = true;

    // Clear previous error states
    clearErrors();

    // Validate required fields
    requiredFields.forEach(field => {
        if (!field.value.trim()) {
            showError(field, 'This field is required');
            isValid = false;
        }
    });

    // Step-specific validation
    if (currentStep === 1) {
        isValid = validatePersonalInfo() && isValid;
    } else if (currentStep === 2) {
        isValid = validateDocuments() && isValid;
    }

    return isValid;
}

// Validate personal information
function validatePersonalInfo() {
    let isValid = true;
    
    // Email validation
    const email = document.getElementById('email');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email.value && !emailRegex.test(email.value)) {
        showError(email, 'Please enter a valid email address');
        isValid = false;
    }

    // Phone validation
    const phone = document.getElementById('phone');
    const phoneRegex = /^[0-9]{10}$/;
    if (phone.value && !phoneRegex.test(phone.value.replace(/\s/g, ''))) {
        showError(phone, 'Please enter a valid 10-digit phone number');
        isValid = false;
    }

    return isValid;
}

// Validate documents
function validateDocuments() {
    let isValid = true;
    
    // No required documents for now
    // All document uploads are optional
    
    return isValid;
}

// Show error for a field
function showError(field, message) {
    const formGroup = field.closest('.form-group');
    formGroup.classList.add('error');
    
    // Remove existing error message
    const existingError = formGroup.querySelector('.error-message');
    if (existingError) {
        existingError.remove();
    }
    
    // Add new error message
    const errorElement = document.createElement('div');
    errorElement.className = 'error-message';
    errorElement.textContent = message;
    formGroup.appendChild(errorElement);
}

// Clear all errors
function clearErrors() {
    document.querySelectorAll('.form-group.error').forEach(group => {
        group.classList.remove('error');
        const errorMessage = group.querySelector('.error-message');
        if (errorMessage) {
            errorMessage.remove();
        }
    });
}

// Setup file upload functionality
function setupFileUploads() {
    const fileInputs = document.querySelectorAll('input[type="file"]');
    
    fileInputs.forEach(input => {
        input.addEventListener('change', handleFileUpload);
    });
}

// Handle file upload
function handleFileUpload(event) {
    const file = event.target.files[0];
    const fileInput = event.target;
    const documentType = fileInput.id;
    const previewElement = document.getElementById(documentType + 'Preview');
    
    if (file) {
        // Validate file size
        const maxSize = fileInput.id === 'photo' ? 2 * 1024 * 1024 : 5 * 1024 * 1024; // 2MB for photo, 5MB for others
        if (file.size > maxSize) {
            showError(fileInput, `File size must be less than ${maxSize / (1024 * 1024)}MB`);
            fileInput.value = '';
            return;
        }

        // Validate file type
        const allowedTypes = getAllowedFileTypes(fileInput.id);
        if (!allowedTypes.includes(file.type)) {
            showError(fileInput, 'Invalid file type. Please upload a valid file.');
            fileInput.value = '';
            return;
        }

        // Show file preview
        showFilePreview(file, previewElement, documentType);
        
        // Clear any errors
        clearFieldError(fileInput);
    }
}

// Get allowed file types for each document
function getAllowedFileTypes(documentType) {
    const typeMap = {
        'resume': ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    };
    
    return typeMap[documentType] || [];
}

// Show file preview
function showFilePreview(file, previewElement, documentType) {
    const fileSize = formatFileSize(file.size);
    const fileName = file.name;
    
    previewElement.innerHTML = `
        <div class="file-info">
            <i class="fas fa-file-alt"></i>
            <div>
                <div class="file-name">${fileName}</div>
                <div class="file-size">${fileSize}</div>
            </div>
            <button type="button" class="remove-file" onclick="removeFile('${documentType}')">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    previewElement.classList.add('show');
}

// Remove file
function removeFile(documentType) {
    const fileInput = document.getElementById(documentType);
    const previewElement = document.getElementById(documentType + 'Preview');
    
    fileInput.value = '';
    previewElement.classList.remove('show');
    previewElement.innerHTML = '';
}

// Format file size
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Clear field error
function clearFieldError(field) {
    const formGroup = field.closest('.form-group');
    if (formGroup.classList.contains('error')) {
        formGroup.classList.remove('error');
        const errorMessage = formGroup.querySelector('.error-message');
        if (errorMessage) {
            errorMessage.remove();
        }
    }
}

// Setup form validation
function setupFormValidation() {
    const form = document.getElementById('applicationForm');
    
    form.addEventListener('submit', handleFormSubmit);
    
    // Real-time validation
    const inputs = form.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
        input.addEventListener('blur', validateField);
        input.addEventListener('input', clearFieldError.bind(null, input));
    });
}

// Validate individual field
function validateField(event) {
    const field = event.target;
    
    if (field.hasAttribute('required') && !field.value.trim()) {
        showError(field, 'This field is required');
    } else {
        clearFieldError(field);
    }
}

// Handle form submission
async function handleFormSubmit(event) {
    event.preventDefault();
    
    if (validateCurrentStep()) {
        const submitBtn = document.getElementById('submitBtn');
        submitBtn.classList.add('loading');
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
        
        try {
            // Prepare form data
            const formData = new FormData();
            
            // Add form fields
            formData.append('firstName', document.getElementById('firstName').value);
            formData.append('lastName', document.getElementById('lastName').value);
            formData.append('email', document.getElementById('email').value);
            formData.append('phone', document.getElementById('phone').value);
            formData.append('city', document.getElementById('city').value);
            formData.append('state', document.getElementById('state').value);
            formData.append('education', document.getElementById('education').value);
            formData.append('experience', document.getElementById('experience').value);
            
            // Add resume file if uploaded
            const resumeFile = document.getElementById('resume').files[0];
            if (resumeFile) {
                formData.append('resume', resumeFile);
            }
            
            // Submit to backend API
            const response = await fetch('/api/applications', {
                method: 'POST',
                body: formData
            });
            
            const result = await response.json();
            
            if (result.success) {
                showSuccessModal(result.data.applicationId);
            } else {
                throw new Error(result.error || 'Submission failed');
            }
            
        } catch (error) {
            console.error('Submission error:', error);
            showErrorModal(error.message || 'Failed to submit application. Please try again.');
        } finally {
            submitBtn.classList.remove('loading');
            submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Application';
        }
    }
}

// Populate review data
function populateReviewData() {
    // Personal Information Review
    const personalInfoReview = document.getElementById('personalInfoReview');
    const personalData = {
        'Full Name': `${document.getElementById('firstName').value} ${document.getElementById('lastName').value}`,
        'Email': document.getElementById('email').value,
        'Phone': document.getElementById('phone').value,
        'City': document.getElementById('city').value,
        'State': document.getElementById('state').value,
        'Education': document.getElementById('education').value,
        'Experience': document.getElementById('experience').value + ' years'
    };
    
    let personalInfoHTML = '<div class="review-grid">';
    Object.entries(personalData).forEach(([label, value]) => {
        if (value) {
            personalInfoHTML += `
                <div class="review-field">
                    <label>${label}</label>
                    <div class="value">${value}</div>
                </div>
            `;
        }
    });
    personalInfoHTML += '</div>';
    personalInfoReview.innerHTML = personalInfoHTML;
    
    // Documents Review
    const documentsReview = document.getElementById('documentsReview');
    const documentTypes = {
        'resume': 'Resume/CV (Optional)'
    };
    
    let documentsHTML = '<div class="review-grid">';
    Object.entries(documentTypes).forEach(([id, label]) => {
        const fileInput = document.getElementById(id);
        const isRequired = fileInput.hasAttribute('required');
        const hasFile = fileInput.files && fileInput.files.length > 0;
        
        documentsHTML += `
            <div class="review-field">
                <label>${label} ${isRequired ? '*' : ''}</label>
                <div class="value">
                    ${hasFile ? 
                        `<i class="fas fa-check-circle" style="color: #10b981;"></i> ${fileInput.files[0].name}` : 
                        `<i class="fas fa-times-circle" style="color: #ef4444;"></i> Not uploaded`
                    }
                </div>
            </div>
        `;
    });
    documentsHTML += '</div>';
    documentsReview.innerHTML = documentsHTML;
}

// Show success modal and redirect to main website
function showSuccessModal(applicationId) {
    const modal = document.getElementById('successModal');
    
    document.getElementById('applicationId').textContent = applicationId;
    modal.classList.add('show');
    
    // Redirect to main website after 3 seconds
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 3000);
}

// Show error modal
function showErrorModal(message) {
    // Create error modal if it doesn't exist
    let errorModal = document.getElementById('errorModal');
    if (!errorModal) {
        errorModal = document.createElement('div');
        errorModal.id = 'errorModal';
        errorModal.className = 'modal';
        errorModal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><i class="fas fa-exclamation-triangle"></i> Error</h3>
                </div>
                <div class="modal-body">
                    <p id="errorMessage">${message}</p>
                </div>
                <div class="modal-footer">
                    <button onclick="closeErrorModal()" class="btn btn-primary">OK</button>
                </div>
            </div>
        `;
        document.body.appendChild(errorModal);
    } else {
        document.getElementById('errorMessage').textContent = message;
    }
    
    errorModal.classList.add('show');
}

// Close error modal
function closeErrorModal() {
    const modal = document.getElementById('errorModal');
    if (modal) {
        modal.classList.remove('show');
    }
}

// Close modal and redirect to main website
function closeModal() {
    const modal = document.getElementById('successModal');
    modal.classList.remove('show');
    
    // Redirect to main website immediately
    window.location.href = 'index.html';
}

// Generate application ID
function generateApplicationId() {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substr(2, 4).toUpperCase();
    return `SK${timestamp}${random}`;
}

// Keyboard navigation
document.addEventListener('keydown', function(event) {
    if (event.key === 'Enter' && event.target.tagName !== 'TEXTAREA') {
        event.preventDefault();
        if (currentStep < totalSteps) {
            nextStep();
        } else {
            document.getElementById('applicationForm').dispatchEvent(new Event('submit'));
        }
    }
});

// Add some utility functions
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 2rem;
        border-radius: 8px;
        color: white;
        font-weight: 600;
        z-index: 10000;
        animation: slideInRight 0.3s ease-out;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
    `;
    
    document.body.appendChild(notification);
    
    // Remove notification after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Add CSS animations for notifications
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);
