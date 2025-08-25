// =====================================
// CAREER HUB BACKEND - server.js (FIXED)
// Supports Students and Companies with Extended Features
// =====================================

const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const path = require('path');
const cors = require('cors');
require('dotenv').config();

const app = express();

// =====================================
// MIDDLEWARE
// =====================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required'
    });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-in-production', (err, user) => {
    if (err) {
      return res.status(403).json({
        success: false,
        message: 'Invalid or expired token'
      });
    }
    req.user = user;
    next();
  });
};

// Role-based middleware
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.userType)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    }
    next();
  };
};

// =====================================
// STATIC ROUTES (Frontend Files)
// =====================================

// Main login page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Student dashboard
app.get('/dashboard.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// Company dashboard
app.get('/company-dashboard.html', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'company-dashboard.html'));
});

// =====================================
// DATABASE CONNECTION
// =====================================

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/careerhub';

mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

mongoose.connection.on('connected', () => {
  console.log('✅ Connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB connection error:', err);
});

// =====================================
// DATABASE MODELS
// =====================================

// Base User Schema
const userSchema = new mongoose.Schema({
  email: { 
    type: String, 
    required: true, 
    unique: true,
    lowercase: true,
    trim: true
  },
  password: { 
    type: String, 
    required: true,
    minlength: 8
  },
  name: { 
    type: String, 
    required: true,
    trim: true
  },
  userType: {
    type: String,
    required: true,
    enum: ['student', 'company']
  },
  // Company-specific fields
  companyName: {
    type: String,
    required: function() { return this.userType === 'company'; },
    trim: true
  },
  industry: {
    type: String,
    default: 'other'
  },
  companySize: {
    type: String,
    enum: ['1-10', '11-50', '51-200', '201-500', '500+'],
    default: '1-10'
  },
  companyDescription: String,
  website: String,
  location: String,
  // Student-specific fields
  university: {
    type: String,
    trim: true
  },
  major: {
    type: String,
    trim: true
  },
  graduationYear: Number,
  gpa: Number,
  skills: [String],
  experience: [{
    title: String,
    company: String,
    duration: String,
    description: String
  }],
  // Common profile fields
  phone: String,
  linkedin: String,
  portfolio: String,
  bio: String,
  // Email verification
  isVerified: { 
    type: Boolean, 
    default: false 
  },
  verificationToken: String,
  // Password reset
  resetPasswordToken: String,
  resetPasswordExpires: Date,
  // Timestamps
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  lastLogin: Date,
  profileCompleted: {
    type: Boolean,
    default: false
  }
  
});
// Internship Schema
const internshipSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  duration: { type: String, required: true },
  location: { type: String, required: true },
  field: { type: String, required: true },   // ✅ new
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});


const Internship = mongoose.model('Internship', internshipSchema);


// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(password) {
  return await bcrypt.compare(password, this.password);
};

// Generate JWT token method
userSchema.methods.generateAuthToken = function() {
  return jwt.sign(
    { 
      userId: this._id, 
      email: this.email, 
      userType: this.userType 
    }, 
    process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    { expiresIn: '7d' }
  );
};

const User = mongoose.model('User', userSchema);

// Job Schema
const jobSchema = new mongoose.Schema({
  title: { 
    type: String, 
    required: true,
    trim: true 
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  companyName: {
    type: String,
    required: true
  },
  description: { 
    type: String, 
    required: true 
  },
  requirements: [String],
  benefits: [String],
  location: { 
    type: String, 
    required: true 
  },
  jobType: {
    type: String,
    enum: ['full-time', 'part-time', 'contract', 'internship'],
    default: 'full-time'
  },
  workType: {
    type: String,
    enum: ['remote', 'on-site', 'hybrid'],
    default: 'on-site'
  },
  salaryMin: Number,
  salaryMax: Number,
  currency: {
    type: String,
    default: 'USD'
  },
  skillsRequired: [String],
  experienceLevel: {
    type: String,
    enum: ['entry', 'mid', 'senior', 'executive'],
    default: 'entry'
  },
  category: {
    type: String,
    default: 'other'
  },
  applicationDeadline: Date,
  status: {
    type: String,
    enum: ['active', 'paused', 'closed'],
    default: 'active'
  },
  applicationsCount: {
    type: Number,
    default: 0
  },
  viewsCount: {
    type: Number,
    default: 0
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
});

jobSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

const Job = mongoose.model('Job', jobSchema);

// Application Schema
const applicationSchema = new mongoose.Schema({
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'reviewing', 'shortlisted', 'interviewed', 'accepted', 'rejected'],
    default: 'pending'
  },
  coverLetter: String,
  resumeUrl: String,
  appliedAt: {
    type: Date,
    default: Date.now
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  notes: [{
    text: String,
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }]
});

applicationSchema.pre('save', function(next) {
  this.lastUpdated = new Date();
  next();
});

const Application = mongoose.model('Application', applicationSchema);

// =====================================
// EMAIL CONFIGURATION
// =====================================

let transporter = null;

const initializeEmail = async () => {
  if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
    transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });
    
    try {
      await transporter.verify();
      console.log('✅ Email service ready');
    } catch (error) {
      console.warn('⚠️  Email service error:', error.message);
      transporter = null;
    }
  } else {
    console.log('ℹ️  Email credentials not provided - email features disabled');
  }
};

initializeEmail();

// Email utility functions
const generateVerificationCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const sendEmail = async (to, subject, html) => {
  try {
    if (!transporter) {
      console.log(`📧 Would send email to: ${to}, Subject: ${subject}`);
      return true; // Return true for development
    }
    
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to,
      subject,
      html
    };
    
    await transporter.sendMail(mailOptions);
    console.log(`📧 Email sent to: ${to}`);
    return true;
  } catch (error) {
    console.error('📧 Email sending error:', error);
    return false;
  }
};

// =====================================
// AUTHENTICATION ROUTES
// =====================================

// LOGIN ROUTE
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;
    
    console.log('🔐 Login attempt for:', email);
    
    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }
    
    // Find user
    const user = await User.findOne({ 
      email: email.toLowerCase().trim()
    });
    
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email or password'
      });
    }
    
    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email or password'
      });
    }
    
    // Update last login
    user.lastLogin = new Date();
    await user.save();
    
    // Generate token
    const token = user.generateAuthToken();
    
    // Prepare user data
    const userData = {
      id: user._id,
      name: user.name,
      email: user.email,
      userType: user.userType,
      isVerified: user.isVerified,
      profileCompleted: user.profileCompleted,
      createdAt: user.createdAt
    };

    // Add type-specific data
    if (user.userType === 'company') {
      userData.companyName = user.companyName;
      userData.industry = user.industry;
      userData.companySize = user.companySize;
      userData.location = user.location;
    } else if (user.userType === 'student') {
      userData.university = user.university;
      userData.major = user.major;
      userData.graduationYear = user.graduationYear;
      userData.skills = user.skills;
    }
    
    console.log(`✅ Login successful for: ${user.email} (${user.userType})`);
    
    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: userData
    });
    
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during login'
    });
  }
});

// REGISTER ROUTE (keeping your existing implementation)
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, userType, companyName } = req.body;
    
    console.log('📝 Registration attempt:', { name, email, userType, companyName });
    
    // Validate input
    if (!name || !email || !password || !userType) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided'
      });
    }
    
    if (!['student', 'company'].includes(userType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user type'
      });
    }
    
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long'
      });
    }
    
    // Company-specific validation
    if (userType === 'company' && (!companyName || companyName.trim().length === 0)) {
      return res.status(400).json({
        success: false,
        message: 'Company name is required for company accounts'
      });
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }
    
    // Create user data
    const userData = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      userType,
      verificationToken: generateVerificationCode()
    };

    // Add type-specific fields
    if (userType === 'company') {
      userData.companyName = companyName.trim();
      userData.industry = 'other';
    }
    
    // Create user
    const user = new User(userData);
    await user.save();
    
    console.log('✅ User created successfully:', user.email);
    
    // Send verification email
    const emailSubject = userType === 'company' 
      ? 'Internconnect - Verify Your Company Account'
      : 'Internconnect - Verify Your Student Account';
      
    const emailSent = await sendEmail(
      user.email,
      emailSubject,
      `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: ${userType === 'company' ? '#3B82F6' : '#10B981'}; text-align: center;">
            Welcome to Internconnect!
          </h2>
          <p>Hi ${user.name},</p>
          <p>Thank you for signing up as a ${userType}! Your verification code is:</p>
          <div style="background: #f3f4f6; padding: 30px; text-align: center; border-radius: 8px; margin: 20px 0;">
            <h1 style="color: ${userType === 'company' ? '#3B82F6' : '#10B981'}; margin: 0; font-size: 2.5em; letter-spacing: 2px;">
              ${user.verificationToken}
            </h1>
          </div>
          <p>Enter this code to verify your account and complete your registration.</p>
          <p>If you didn't create an account, please ignore this email.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">
          <p style="color: #6b7280; font-size: 0.9em; text-align: center;">Internconnect Team</p>
        </div>
      `
    );
    
    // Generate token for immediate login
    const token = user.generateAuthToken();
    
    // Prepare response data
    const responseUserData = {
      id: user._id,
      name: user.name,
      email: user.email,
      userType: user.userType,
      isVerified: user.isVerified,
      profileCompleted: user.profileCompleted
    };

    if (user.userType === 'company') {
      responseUserData.companyName = user.companyName;
      responseUserData.industry = user.industry;
    }
    
    res.status(201).json({
      success: true,
      message: `${userType === 'company' ? 'Company' : 'Student'} account created successfully!${emailSent ? ' Please check your email for verification code.' : ''}`,
      token,
      user: responseUserData
    });
    
  } catch (error) {
    console.error('❌ Registration error:', error);
    
    // Handle duplicate email error
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: messages[0] || 'Validation error'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Server error during registration'
    });
  }
});

// =====================================
// JOB MANAGEMENT ROUTES
// =====================================

// Get all jobs (with filtering and pagination)
app.get('/api/jobs', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      location,
      jobType,
      workType,
      experienceLevel,
      category,
      salaryMin,
      salaryMax
    } = req.query;

    // Build filter object
    const filter = { status: 'active' };

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { companyName: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    if (location) {
      filter.location = { $regex: location, $options: 'i' };
    }

    if (jobType) {
      filter.jobType = jobType;
    }

    if (workType) {
      filter.workType = workType;
    }

    if (experienceLevel) {
      filter.experienceLevel = experienceLevel;
    }

    if (category) {
      filter.category = category;
    }

    if (salaryMin || salaryMax) {
      filter.$or = filter.$or || [];
      if (salaryMin) {
        filter.$or.push({ salaryMax: { $gte: parseInt(salaryMin) } });
      }
      if (salaryMax) {
        filter.$or.push({ salaryMin: { $lte: parseInt(salaryMax) } });
      }
    }

    // Execute query with pagination
    const skip = (page - 1) * limit;
    const jobs = await Job.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('company', 'name companyName industry location');

    const total = await Job.countDocuments(filter);

    res.json({
      success: true,
      jobs,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        count: jobs.length,
        totalJobs: total
      }
    });

  } catch (error) {
    console.error('❌ Get jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Get single job by ID
app.get('/api/jobs/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('company', 'name companyName industry location website companyDescription');

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // Increment views count
    job.viewsCount += 1;
    await job.save();

    res.json({
      success: true,
      job
    });

  } catch (error) {
    console.error('❌ Get job error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Create new job (companies only)
app.post('/api/jobs', authenticateToken, requireRole(['company']), async (req, res) => {
  try {
    const company = await User.findById(req.user.userId);
    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    const jobData = {
      ...req.body,
      company: company._id,
      companyName: company.companyName
    };

    const job = new Job(jobData);
    await job.save();

    console.log('✅ Job created:', job.title);

    res.status(201).json({
      success: true,
      message: 'Job posted successfully',
      job
    });

  } catch (error) {
    console.error('❌ Create job error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: messages[0] || 'Validation error'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Get company's jobs
app.get('/api/company/jobs', authenticateToken, requireRole(['company']), async (req, res) => {
  try {
    const jobs = await Job.find({ company: req.user.userId })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      jobs
    });

  } catch (error) {
    console.error('❌ Get company jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// =====================================
// APPLICATION ROUTES
// =====================================

// Apply to job (students only)
app.post('/api/jobs/:jobId/apply', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const { coverLetter } = req.body;
    const jobId = req.params.jobId;
    const studentId = req.user.userId;

    // Check if job exists
    const job = await Job.findById(jobId);
    if (!job || job.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Job not found or no longer active'
      });
    }

    // Check if already applied
    const existingApplication = await Application.findOne({
      job: jobId,
      student: studentId
    });

    if (existingApplication) {
      return res.status(400).json({
        success: false,
        message: 'You have already applied to this job'
      });
    }

    // Create application
    const application = new Application({
      job: jobId,
      student: studentId,
      company: job.company,
      coverLetter
    });

    await application.save();

    // Update job applications count
    job.applicationsCount += 1;
    await job.save();

    console.log('✅ Application submitted for job:', job.title);

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      application
    });

  } catch (error) {
    console.error('❌ Job application error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Get student's applications
app.get('/api/student/applications', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const applications = await Application.find({ student: req.user.userId })
      .populate('job', 'title companyName location jobType status')
      .populate('company', 'companyName')
      .sort({ appliedAt: -1 });

    res.json({
      success: true,
      applications
    });

  } catch (error) {
    console.error('❌ Get applications error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Get applications for company's jobs
app.get('/api/company/applications', authenticateToken, requireRole(['company']), async (req, res) => {
  try {
    const applications = await Application.find({ company: req.user.userId })
      .populate('job', 'title')
      .populate('student', 'name email university major graduationYear skills')
      .sort({ appliedAt: -1 });

    res.json({
      success: true,
      applications
    });

  } catch (error) {
    console.error('❌ Get company applications error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Update application status (companies only)
app.patch('/api/applications/:id/status', authenticateToken, requireRole(['company']), async (req, res) => {
  try {
    const { status } = req.body;
    const applicationId = req.params.id;

    const validStatuses = ['pending', 'reviewing', 'shortlisted', 'interviewed', 'accepted', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const application = await Application.findOneAndUpdate(
      { _id: applicationId, company: req.user.userId },
      { status },
      { new: true }
    ).populate('student', 'name email')
     .populate('job', 'title');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    console.log('✅ Application status updated:', status);

    // Send notification email to student
    if (application.student && application.student.email) {
      await sendEmail(
        application.student.email,
        `Application Status Update - ${application.job.title}`,
        `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #3B82F6; text-align: center;">Application Status Update</h2>
            <p>Hi ${application.student.name},</p>
            <p>Your application for <strong>${application.job.title}</strong> has been updated.</p>
            <div style="background: #f3f4f6; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #3B82F6; margin: 0;">Status: ${status.toUpperCase()}</h3>
            </div>
            <p>Please log in to your Internconnect account to view more details.</p>
            <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">
            <p style="color: #6b7280; font-size: 0.9em; text-align: center;">Internconnect Team</p>
          </div>
        `
      );
    }

    res.json({
      success: true,
      message: 'Application status updated successfully',
      application
    });

  } catch (error) {
    console.error('❌ Update application status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// =====================================
// PROFILE ROUTES
// =====================================

// Get user profile
app.get('/api/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user
    });

  } catch (error) {
    console.error('❌ Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Update user profile
app.put('/api/profile', authenticateToken, async (req, res) => {
  try {
    const updates = req.body;
    delete updates.password; // Don't allow password updates through this route
    delete updates.email;    // Don't allow email updates without verification

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    console.log('✅ Profile updated for:', user.email);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user
    });

  } catch (error) {
    console.error('❌ Update profile error:', error);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: messages[0] || 'Validation error'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// =====================================
// DASHBOARD ANALYTICS ROUTES
// =====================================

// Student dashboard stats
app.get('/api/student/dashboard', authenticateToken, requireRole(['student']), async (req, res) => {
  try {
    const studentId = req.user.userId;

    // Get application statistics
    const totalApplications = await Application.countDocuments({ student: studentId });
    const pendingApplications = await Application.countDocuments({ 
      student: studentId, 
      status: 'pending' 
    });
    const reviewingApplications = await Application.countDocuments({ 
      student: studentId, 
      status: 'reviewing' 
    });
    const shortlistedApplications = await Application.countDocuments({ 
      student: studentId, 
      status: 'shortlisted' 
    });
    const interviewedApplications = await Application.countDocuments({ 
      student: studentId, 
      status: 'interviewed' 
    });
    const acceptedApplications = await Application.countDocuments({ 
      student: studentId, 
      status: 'accepted' 
    });
    const rejectedApplications = await Application.countDocuments({ 
      student: studentId, 
      status: 'rejected' 
    });

    // Get recent applications
    const recentApplications = await Application.find({ student: studentId })
      .populate('job', 'title companyName location')
      .sort({ appliedAt: -1 })
      .limit(5);

    // Get recommended jobs (simple recommendation based on user's skills/major)
    const user = await User.findById(studentId);
    const recommendedJobs = await Job.find({
      status: 'active',
      $or: [
        { skillsRequired: { $in: user.skills || [] } },
        { category: user.major }
      ]
    }).limit(5).sort({ createdAt: -1 });

    const stats = {
      totalApplications,
      pendingApplications,
      reviewingApplications,
      shortlistedApplications,
      interviewedApplications,
      acceptedApplications,
      rejectedApplications,
      recentApplications,
      recommendedJobs
    };

    res.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('❌ Student dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Company dashboard stats
app.get('/api/company/dashboard', authenticateToken, requireRole(['company']), async (req, res) => {
  try {
    const companyId = req.user.userId;

    // Get job statistics
    const totalJobs = await Job.countDocuments({ company: companyId });
    const activeJobs = await Job.countDocuments({ 
      company: companyId, 
      status: 'active' 
    });
    const pausedJobs = await Job.countDocuments({ 
      company: companyId, 
      status: 'paused' 
    });
    const closedJobs = await Job.countDocuments({ 
      company: companyId, 
      status: 'closed' 
    });

    // Get application statistics
    const totalApplications = await Application.countDocuments({ company: companyId });
    const pendingApplications = await Application.countDocuments({ 
      company: companyId, 
      status: 'pending' 
    });
    const reviewingApplications = await Application.countDocuments({ 
      company: companyId, 
      status: 'reviewing' 
    });
    const shortlistedApplications = await Application.countDocuments({ 
      company: companyId, 
      status: 'shortlisted' 
    });
    const acceptedApplications = await Application.countDocuments({ 
      company: companyId, 
      status: 'accepted' 
    });

    // Get recent applications
    const recentApplications = await Application.find({ company: companyId })
      .populate('student', 'name email university major')
      .populate('job', 'title')
      .sort({ appliedAt: -1 })
      .limit(10);

    // Get top performing jobs
    const topJobs = await Job.find({ company: companyId })
      .sort({ applicationsCount: -1, viewsCount: -1 })
      .limit(5);

    const stats = {
      totalJobs,
      activeJobs,
      pausedJobs,
      closedJobs,
      totalApplications,
      pendingApplications,
      reviewingApplications,
      shortlistedApplications,
      acceptedApplications,
      recentApplications,
      topJobs
    };

    res.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('❌ Company dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// =====================================
// SEARCH AND FILTER ROUTES
// =====================================

// Advanced job search
app.post('/api/jobs/search', async (req, res) => {
  try {
    const {
      keywords,
      location,
      jobType,
      workType,
      experienceLevel,
      salaryRange,
      skills,
      page = 1,
      limit = 10
    } = req.body;

    // Build complex search query
    const searchQuery = { status: 'active' };

    // Keyword search
    if (keywords && keywords.trim()) {
      searchQuery.$text = { $search: keywords };
    }

    // Location filter
    if (location && location.trim()) {
      searchQuery.location = { $regex: location, $options: 'i' };
    }

    // Job type filter
    if (jobType && jobType.length > 0) {
      searchQuery.jobType = { $in: jobType };
    }

    // Work type filter
    if (workType && workType.length > 0) {
      searchQuery.workType = { $in: workType };
    }

    // Experience level filter
    if (experienceLevel && experienceLevel.length > 0) {
      searchQuery.experienceLevel = { $in: experienceLevel };
    }

    // Salary range filter
    if (salaryRange && (salaryRange.min || salaryRange.max)) {
      if (salaryRange.min) {
        searchQuery.salaryMin = { $gte: salaryRange.min };
      }
      if (salaryRange.max) {
        searchQuery.salaryMax = { $lte: salaryRange.max };
      }
    }

    // Skills filter
    if (skills && skills.length > 0) {
      searchQuery.skillsRequired = { $in: skills };
    }

    const skip = (page - 1) * limit;
    
    let query = Job.find(searchQuery)
      .populate('company', 'companyName industry location')
      .skip(skip)
      .limit(parseInt(limit));

    // Sort by relevance if text search, otherwise by date
    if (keywords && keywords.trim()) {
      query = query.sort({ score: { $meta: 'textScore' } });
    } else {
      query = query.sort({ createdAt: -1 });
    }

    const jobs = await query;
    const total = await Job.countDocuments(searchQuery);

    res.json({
      success: true,
      jobs,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        count: jobs.length,
        totalJobs: total
      }
    });

  } catch (error) {
    console.error('❌ Advanced search error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// Get filter options (for dropdown menus)
app.get('/api/filters', async (req, res) => {
  try {
    // Get unique values for filter dropdowns
    const locations = await Job.distinct('location', { status: 'active' });
    const industries = await User.distinct('industry', { userType: 'company' });
    const skills = await Job.distinct('skillsRequired', { status: 'active' });
    const categories = await Job.distinct('category', { status: 'active' });

    res.json({
      success: true,
      filters: {
        locations: locations.filter(Boolean).sort(),
        industries: industries.filter(Boolean).sort(),
        skills: skills.filter(Boolean).sort(),
        categories: categories.filter(Boolean).sort(),
        jobTypes: ['full-time', 'part-time', 'contract', 'internship'],
        workTypes: ['remote', 'on-site', 'hybrid'],
        experienceLevels: ['entry', 'mid', 'senior', 'executive']
      }
    });

  } catch (error) {
    console.error('❌ Get filters error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// =====================================
// INTERNSHIP ROUTES
// =====================================

// Create Internship
app.post('/api/internships', authenticateToken, requireRole(['company']), async (req, res) => {
  try {
   const { title, description, duration, field, location } = req.body;

if (!title || !description || !duration || !field || !location) {
  return res.status(400).json({ success: false, message: 'All fields are required' });
}

const internship = new Internship({
  title,
  description,
  duration,
  field,       // 👈 save field
  location,
  companyId: req.user.userId
});

    await internship.save();
    res.json({ success: true, internship });
  } catch (error) {
    console.error('❌ Error creating internship:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get internships by company
app.get('/api/internships', authenticateToken, requireRole(['company']), async (req, res) => {
  try {
    const internships = await Internship.find({ companyId: req.user.userId }) // ✅ FIXED HERE
      .sort({ createdAt: -1 });

    res.json({ success: true, internships });
  } catch (error) {
    console.error('❌ Error fetching internships:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Delete internship
app.delete('/api/internships/:id', authenticateToken, requireRole(['company']), async (req, res) => {
  try {
    const internship = await Internship.findOneAndDelete({ 
      _id: req.params.id, 
      companyId: req.user.userId  // ✅ FIXED HERE
    });

    if (!internship) {
      return res.status(404).json({ success: false, message: 'Internship not found' });
    }

    res.json({ success: true, message: 'Internship deleted' });
  } catch (error) {
    console.error('❌ Error deleting internship:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// =====================================
// PUBLIC ROUTE: Fetch all internships (for explore page)
// =====================================
app.get('/api/public/internships', async (req, res) => {
  try {
    const internships = await Internship.find()
      .populate('companyId', 'companyName industry location') // ✅ use companyName
      .sort({ createdAt: -1 });

    res.json({ success: true, internships });
  } catch (error) {
    console.error('❌ Error fetching public internships:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});





// =====================================
// EXISTING AUTH ROUTES (keeping your implementations)
// =====================================

// FORGOT PASSWORD ROUTE
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    
    console.log('🔐 Password reset request for:', email);
    
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }
    
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    
    // Always return success for security
    if (!user) {
      return res.json({
        success: true,
        message: 'If an account with that email exists, a verification code has been sent.'
      });
    }
    
    // Generate reset token
    const resetToken = generateVerificationCode();
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();
    
    // Send reset email
    const emailSent = await sendEmail(
      user.email,
      'Internconnect - Password Reset',
      `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #F59E0B; text-align: center;">Password Reset Request</h2>
          <p>Hi ${user.name},</p>
          <p>You requested a password reset. Your verification code is:</p>
          <div style="background: #f3f4f6; padding: 30px; text-align: center; border-radius: 8px; margin: 20px 0;">
            <h1 style="color: #F59E0B; margin: 0; font-size: 2.5em; letter-spacing: 2px;">
              ${resetToken}
            </h1>
          </div>
          <p><strong>This code expires in 1 hour.</strong></p>
          <p>If you didn't request this reset, please ignore this email.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">
          <p style="color: #6b7280; font-size: 0.9em; text-align: center;">Internconnect Team</p>
        </div>
      `
    );
    
    console.log('📧 Password reset email sent to:', user.email);
    
    res.json({
      success: true,
      message: 'If an account with that email exists, a verification code has been sent.'
    });
    
  } catch (error) {
    console.error('❌ Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// RESET PASSWORD ROUTE
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;
    
    if (!email || !code || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }
    
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long'
      });
    }
    
    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      resetPasswordToken: code,
      resetPasswordExpires: { $gt: Date.now() }
    });
    
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset code'
      });
    }
    
    // Update password
    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    
    console.log('✅ Password reset successful for:', user.email);
    
    res.json({
      success: true,
      message: 'Password reset successful! You can now login with your new password.'
    });
    
  } catch (error) {
    console.error('❌ Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// VERIFY EMAIL ROUTE
app.post('/api/auth/verify-email', async (req, res) => {
  try {
    const { email, code } = req.body;
    
    if (!email || !code) {
      return res.status(400).json({
        success: false,
        message: 'Email and verification code are required'
      });
    }
    
    const user = await User.findOne({ 
      email: email.toLowerCase().trim(),
      verificationToken: code
    });
    
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code'
      });
    }
    
    user.isVerified = true;
    user.verificationToken = undefined;
    await user.save();
    
    const token = user.generateAuthToken();
    
    // Prepare user data
    const userData = {
      id: user._id,
      name: user.name,
      email: user.email,
      userType: user.userType,
      isVerified: user.isVerified,
      profileCompleted: user.profileCompleted
    };

    if (user.userType === 'company') {
      userData.companyName = user.companyName;
      userData.industry = user.industry;
    } else if (user.userType === 'student') {
      userData.university = user.university;
      userData.major = user.major;
      userData.graduationYear = user.graduationYear;
    }
    
    console.log('✅ Email verified for:', user.email);
    
    res.json({
      success: true,
      message: 'Email verified successfully!',
      token,
      user: userData
    });
    
  } catch (error) {
    console.error('❌ Email verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// =====================================
// UTILITY ROUTES
// =====================================

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    email: transporter ? 'configured' : 'disabled'
  });
});

// Enhanced stats
app.get('/api/stats', async (req, res) => {
  try {
    const stats = {
      users: {
        total: await User.countDocuments(),
        students: await User.countDocuments({ userType: 'student' }),
        companies: await User.countDocuments({ userType: 'company' }),
        verified: await User.countDocuments({ isVerified: true })
      },
      jobs: {
        total: await Job.countDocuments(),
        active: await Job.countDocuments({ status: 'active' }),
        paused: await Job.countDocuments({ status: 'paused' }),
        closed: await Job.countDocuments({ status: 'closed' })
      },
      applications: {
        total: await Application.countDocuments(),
        pending: await Application.countDocuments({ status: 'pending' }),
        accepted: await Application.countDocuments({ status: 'accepted' }),
        rejected: await Application.countDocuments({ status: 'rejected' })
      }
    };
    
    res.json({
      success: true,
      stats
    });
    
  } catch (error) {
    console.error('❌ Stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// =====================================
// ERROR HANDLING
// =====================================

// Handle 404 for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found'
  });
});

// Catch-all for frontend routes (SPA support)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('❌ Unhandled error:', error);
  
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : error.message
  });
});

// =====================================
// SERVER STARTUP
// =====================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`
🚀 Career Hub Backend Server Started
==========================================`);
  
  console.log(`🌐 Server running: http://localhost:${PORT}`);
  console.log(`📁 Frontend files: ./public directory`);
  if (mongoose.connection.readyState === 1) {
    console.log(`🗄️  MongoDB: Connected successfully`);
  } else {
    console.log(`🗄️  MongoDB: Connection pending...`);
  }
  console.log(`📧 Email service: ${transporter ? 'Ready' : 'Disabled'}`);
  console.log(`==========================================`);
});

// Graceful shutdown
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

function shutdown() {
  console.log('🛑 Shutting down gracefully...');
  mongoose.connection.close(() => {
    console.log('📦 MongoDB connection closed');
    process.exit(0);
  });
}