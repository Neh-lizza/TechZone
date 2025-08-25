# 🔐 SecureApp - Complete Setup Guide

A modern authentication system with secure backend and beautiful frontend.

## 📋 Table of Contents
- [Prerequisites](#prerequisites)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Configuration](#configuration)
- [Database Setup](#database-setup)
- [Email Configuration](#email-configuration)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Frontend Features](#frontend-features)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

## 🛠️ Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (version 14.0.0 or higher)
- **npm** (comes with Node.js)
- **MongoDB** (local installation or MongoDB Atlas account)
- **Git** (for version control)

### Check Installation:
```bash
node --version
npm --version
mongo --version  # or mongosh --version for newer versions
```

## 📁 Project Structure

Create your project directory with this structure:

```
secureapp/
├── server.js              # Backend server
├── package.json           # Dependencies and scripts
├── .env                   # Environment variables (create this)
├── .env.example           # Environment template
├── .gitignore             # Git ignore rules
├── README.md              # This file
└── public/                # Frontend files
    ├── index.html         # Authentication page
    ├── dashboard.html     # Dashboard page (create this)
    └── assets/            # Optional: CSS, JS, images
```

## 🚀 Installation

### Step 1: Initialize Project
```bash
# Create project directory
mkdir secureapp
cd secureapp

# Initialize npm project
npm init -y
```

### Step 2: Install Dependencies
```bash
# Install production dependencies
npm install express mongoose bcryptjs jsonwebtoken nodemailer cors dotenv

# Install development dependencies
npm install --save-dev nodemon
```

### Step 3: Create Files
Copy the provided `server.js`, `package.json`, and `.env.example` files to your project directory.

### Step 4: Create Public Directory
```bash
# Create public directory for frontend files
mkdir public

# Move your HTML files to public directory
# Place your index.html (auth page) in public/
# Create dashboard.html in public/
```

## ⚙️ Configuration

### Step 1: Create Environment File
```bash
cp .env.example .env
```

### Step 2: Configure .env File
Open `.env` and update the following variables:

```bash
# Server Configuration
PORT=5000

# MongoDB Configuration
# For local MongoDB:
MONGODB_URI=mongodb://localhost:27017/secureapp
# For MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/secureapp

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters-long

# Email Configuration (Gmail)
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password

# Environment
NODE_ENV=development
```

### Step 3: Create .gitignore
```bash
# Create .gitignore file
cat > .gitignore << EOF
# Environment variables
.env

# Dependencies
node_modules/

# Logs
*.log
logs/

# Runtime data
pids/
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/

# OS generated files
.DS_Store
.DS_Store?
._*
.Spotlight-V100
.Trashes
ehthumbs.db
Thumbs.db

# IDE files
.vscode/
.idea/
*.swp
*.swo

# Build outputs
dist/
build/
EOF
```

## 🗄️ Database Setup

### Option A: Local MongoDB Installation

1. **Install MongoDB Community Edition:**
   - **Windows**: Download from [MongoDB Download Center](https://www.mongodb.com/try/download/community)
   - **macOS**: `brew install mongodb-community`
   - **Linux**: Follow [official installation guide](https://docs.mongodb.com/manual/administration/install-on-linux/)

2. **Start MongoDB Service:**
   ```bash
   # macOS (with Homebrew)
   brew services start mongodb/brew/mongodb-community

   # Linux (systemd)
   sudo systemctl start mongod

   # Windows
   # Start MongoDB service from Services app or run:
   net start MongoDB
   ```

3. **Verify Connection:**
   ```bash
   mongo
   # or for newer versions:
   mongosh
   ```

### Option B: MongoDB Atlas (Cloud)

1. **Create Atlas Account:**
   - Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
   - Sign up for free account

2. **Create Cluster:**
   - Choose "Build a Database"
   - Select "Shared" (free tier)
   - Choose cloud provider and region
   - Create cluster

3. **Setup Database Access:**
   - Go to "Database Access"
   - Add new database user
   - Choose "Password" authentication
   - Set username and password
   - Grant "Read and write to any database"

4. **Setup Network Access:**
   - Go to "Network Access"
   - Add IP Address
   - Choose "Add Current IP Address" or "Allow Access from Anywhere" (0.0.0.0/0)

5. **Get Connection String:**
   - Go to "Database" 
   - Click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy connection string
   - Replace `<password>` with your database user password
   - Update `MONGODB_URI` in your `.env` file

## 📧 Email Configuration

### Gmail Setup (Recommended)

1. **Enable 2-Factor Authentication:**
   - Go to your Google Account settings
   - Enable 2-Factor Authentication

2. **Generate App Password:**
   - Go to Google Account > Security > 2-Step Verification
   - Scroll down to "App passwords"
   - Select app: "Mail"
   - Select device: "Other (Custom name)"
   - Enter "SecureApp" as the name
   - Copy the generated 16-character password

3. **Update .env File:**
   ```bash
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASSWORD=your-16-character-app-password
   ```

### Alternative Email Services

#### Outlook/Hotmail:
```javascript
// In server.js, update transporter config:
const transporter = nodemailer.createTransporter({
  service: 'hotmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});
```

#### Custom SMTP:
```javascript
// In server.js, update transporter config:
const transporter = nodemailer.createTransporter({
  host: 'smtp.your-email-provider.com',
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});
```

## 🏃‍♂️ Running the Application

### Step 1: Update package.json Scripts
Ensure your `package.json` has these scripts:
```json
{
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js",
    "test": "echo \"Error: no test specified\" && exit 1"
  }
}
```

### Step 2: Start the Server

**Development Mode (with auto-restart):**
```bash
npm run dev
```

**Production Mode:**
```bash
npm start
```

### Step 3: Access the Application
- **Frontend**: http://localhost:5000
- **Dashboard**: http://localhost:5000/dashboard
- **API Health Check**: http://localhost:5000/api/health

## 📚 API Documentation

### Base URL: `http://localhost:5000/api`

### Authentication Endpoints

#### 1. Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Account created successfully! Please check your email for verification code.",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

#### 2. Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securepassword123",
  "rememberMe": false
}
```

**Response:**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "isVerified": true
  }
}
```

#### 3. Forgot Password
```http
POST /api/auth/forgot-password
Content-Type: application/json

{
  "email": "john@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "message": "If an account with that email exists, a verification code has been sent."
}
```

#### 4. Reset Password
```http
POST /api/auth/reset-password
Content-Type: application/json

{
  "email": "john@example.com",
  "code": "123456",
  "newPassword": "newsecurepassword123"
}
```

#### 5. Get Profile (Protected Route)
```http
GET /api/auth/profile
Authorization: Bearer your-jwt-token
```

### Error Responses
All error responses follow this format:
```json
{
  "success": false,
  "message": "Error description"
}
```

## 🎨 Frontend Features

Your authentication frontend includes:

### ✨ **Modern UI Features:**
- **Dark/Light Mode Toggle**
- **Responsive Design**
- **Smooth Animations**
- **Form Validation**
- **Loading States**
- **Error Handling**
- **Success Messages**
- **Password Visibility Toggle**
- **Remember Me Option**

### 🔒 **Security Features:**
- **Client-side validation**
- **Secure form handling**
- **Token-based authentication**
- **Session management**
- **CSRF protection**

### ♿ **Accessibility Features:**
- **Screen reader support**
- **Keyboard navigation**
- **Focus management**
- **ARIA labels**
- **Color contrast compliance**

## 🚀 Deployment

### Heroku Deployment

1. **Install Heroku CLI**
2. **Create Heroku App:**
   ```bash
   heroku create your-app-name
   ```

3. **Set Environment Variables:**
   ```bash
   heroku config:set NODE_ENV=production
   heroku config:set JWT_SECRET=your-secret-key
   heroku config:set MONGODB_URI=your-mongodb-atlas-uri
   heroku config:set EMAIL_USER=your-email
   heroku config:set EMAIL_PASSWORD=your-app-password
   ```

4. **Deploy:**
   ```bash
   git add .
   git commit -m "Initial deployment"
   git push heroku main
   ```

### Vercel Deployment

1. **Install Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **Deploy:**
   ```bash
   vercel --prod
   ```

3. **Set Environment Variables in Vercel dashboard**

### Railway Deployment

1. **Connect GitHub repository to Railway**
2. **Set environment variables in Railway dashboard**
3. **Deploy automatically on push**

## 🔧 Troubleshooting

### Common Issues

#### 1. MongoDB Connection Error
```bash
Error: MongoNetworkError: failed to connect to server
```
**Solutions:**
- Check if MongoDB is running
- Verify connection string in `.env`
- For Atlas: Check network access settings

#### 2. Email Not Sending
```bash
Email sending error: Invalid login
```
**Solutions:**
- Verify Gmail App Password is correct
- Enable 2FA and regenerate App Password
- Check EMAIL_USER and EMAIL_PASSWORD in `.env`

#### 3. JWT Token Error
```bash
JsonWebTokenError: invalid token
```
**Solutions:**
- Check if JWT_SECRET is set in `.env`
- Ensure JWT_SECRET is at least 32 characters long
- Clear browser localStorage and login again

#### 4. CORS Error
```bash
Access to fetch blocked by CORS policy
```
**Solutions:**
- Ensure CORS is enabled in server.js (already included)
- Check if frontend and backend are on same domain in production

#### 5. Port Already in Use
```bash
Error: listen EADDRINUSE: address already in use :::5000
```
**Solutions:**
```bash
# Kill process using port 5000
lsof -ti:5000 | xargs kill -9

# Or use different port
PORT=3000 npm run dev
```

### Debug Mode

Enable debug logging by adding to your `.env`:
```bash
DEBUG=true
NODE_ENV=development
```

### Testing API Endpoints

Use tools like:
- **Postman**
- **Insomnia**
- **curl**
- **VS Code REST Client**

Example curl test:
```bash
# Test registration
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"testpass123"}'
```

## 📝 Additional Notes

### Security Best Practices
- Change JWT_SECRET in production
- Use HTTPS in production
- Implement rate limiting
- Add input sanitization
- Use environment variables for secrets
- Regularly update dependencies

### Performance Optimization
- Implement Redis for session storage
- Add request caching
- Optimize database queries
- Use CDN for static assets
- Enable gzip compression

### Monitoring
- Add logging middleware
- Implement health checks
- Monitor database performance
- Set up error tracking (e.g., Sentry)

## 🤝 Support

If you encounter issues:

1. Check this troubleshooting guide
2. Review server logs in terminal
3. Check browser developer console
4. Verify environment variables
5. Test API endpoints individually

## 📄 License

This project is licensed under the MIT License.

---

**🎉 Congratulations!** You now have a fully functional authentication system. Your users can register, login, reset passwords, and access protected routes securely.

