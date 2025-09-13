# Store Rating System - FullStack Challenge

A comprehensive web application that allows users to submit ratings for stores registered on the platform. Built with React.js frontend and Node.js/Express.js backend with MySQL database.

## 🚀 Features

### User Roles & Permissions
- **System Administrator**: Full system control with user/store management
- **Normal User**: Rate stores, search functionality, password management
- **Store Owner**: View ratings and user feedback for owned stores

### Core Functionality
- ✅ User authentication with JWT tokens
- ✅ Role-based access control
- ✅ Store rating system (1-5 stars)
- ✅ Search and filter functionality
- ✅ Password update for all user types
- ✅ Admin dashboard with statistics
- ✅ User and store management (Admin)
- ✅ Owner dashboard with rating analytics

## 🛠️ Tech Stack

### Backend
- **Framework**: Express.js
- **Database**: MySQL
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcryptjs
- **Validation**: Custom validation with regex patterns

### Frontend
- **Framework**: React.js
- **Routing**: React Router DOM
- **HTTP Client**: Axios
- **Styling**: Inline CSS with modern design

## 📋 Prerequisites

- Node.js (v14 or higher)
- MySQL (v8.0 or higher)
- npm or yarn package manager

## 🚀 Installation & Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd fullstack-challenge
```

### 2. Database Setup
```bash
# Start MySQL service
# Create database and import schema
mysql -u root -p < database_schema.sql
```

### 3. Backend Setup
```bash
cd backend
npm install

# Create environment file
cp ../env.example .env

# Edit .env file with your database credentials
# PORT=5000
# DB_HOST=localhost
# DB_USER=root
# DB_PASSWORD=your_mysql_password
# DB_NAME=store_rating_system
# JWT_SECRET=your_super_secret_jwt_key

# Start backend server
npm start
```

### 4. Frontend Setup
```bash
cd frontend
npm install

# Start frontend development server
npm start
```

### 5. Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

## 👥 Default Users

The database comes with sample users for testing:

| Role | Email | Password | Name |
|------|-------|----------|------|
| Admin | admin@example.com | TestPass123! | Administrator Default Long Name 12345 |
| Owner | owner@example.com | TestPass123! | Store Owner Long Name Example 12345 |
| User | user@example.com | TestPass123! | Regular User Long Name Example 12345 |

## 📊 Database Schema

### Tables
- **users**: User accounts with roles (admin, user, owner)
- **stores**: Store information with optional owner assignment
- **ratings**: User ratings for stores (1-5 stars)

### Key Features
- Foreign key constraints for data integrity
- Unique constraints (one rating per user per store)
- Indexes for optimal performance
- Views for common queries

## 🔐 Security Features

- **Password Requirements**: 8-16 characters, uppercase + special character
- **Input Validation**: Email regex, name length (20-60 chars), address length (≤400 chars)
- **JWT Tokens**: 8-hour expiration with secure secret
- **Password Hashing**: bcryptjs with salt rounds
- **Role-based Access**: Middleware protection on sensitive routes

## 🎯 API Endpoints

### Authentication
- `POST /auth/signup` - User registration
- `POST /auth/login` - User login
- `PUT /auth/update-password` - Password update
- `GET /auth/me` - Get current user info

### Admin Routes
- `GET /admin/dashboard` - System statistics
- `POST /admin/users` - Create users
- `GET /admin/users` - List users with filtering
- `GET /admin/users/:id` - User details
- `POST /admin/stores` - Create stores
- `GET /admin/stores` - List stores with ratings

### Store Routes
- `GET /stores` - Public store listing
- `GET /stores/:id` - Store details
- `POST /stores/:id/rate` - Rate a store

### Owner Routes
- `GET /owner/dashboard` - Owner's stores and ratings

## 🎨 User Interface

### Features
- **Responsive Design**: Works on desktop and mobile
- **Role-based Navigation**: Different menus based on user role
- **Interactive Rating System**: 5-star rating with hover effects
- **Search & Filter**: Real-time search and filtering
- **Modal Forms**: Clean modal interfaces for forms
- **Loading States**: User feedback during API calls

### Components
- **Login/Signup**: Authentication forms with validation
- **Stores**: Store listing with rating functionality
- **AdminDashboard**: Comprehensive admin management interface
- **OwnerDashboard**: Store analytics and user feedback
- **PasswordUpdate**: Secure password change functionality

## 🔧 Development

### Backend Development
```bash
cd backend
npm install
npm start
```

### Frontend Development
```bash
cd frontend
npm install
npm start
```

### Database Management
```bash
# Create admin user
node create_admin.js "Admin Name (20+ chars)" admin@email.com "Password123!" "Address"

# Access MySQL
mysql -u root -p store_rating_system
```

## 📝 Form Validations

### Name
- Minimum: 20 characters
- Maximum: 60 characters

### Email
- Standard email format validation
- Unique constraint in database

### Address
- Maximum: 400 characters
- Optional field

### Password
- Length: 8-16 characters
- Must include: At least one uppercase letter
- Must include: At least one special character

## 🚀 Deployment

### Production Considerations
1. **Environment Variables**: Use secure environment variables
2. **Database**: Use production MySQL instance
3. **JWT Secret**: Use strong, random JWT secret
4. **HTTPS**: Enable SSL/TLS in production
5. **CORS**: Configure CORS for production domains

### Build for Production
```bash
# Frontend build
cd frontend
npm run build

# Backend (no build step needed)
cd backend
npm start
```

## 🐛 Troubleshooting

### Common Issues
1. **Database Connection**: Check MySQL service and credentials
2. **Port Conflicts**: Ensure ports 3000 and 5000 are available
3. **JWT Errors**: Verify JWT_SECRET is set correctly
4. **CORS Issues**: Check backend CORS configuration

### Logs
- Backend logs: Console output
- Frontend logs: Browser developer tools
- Database logs: MySQL error logs

## 📄 License

This project is created for educational purposes as part of a fullstack development challenge.

## 🤝 Contributing

This is a challenge project. For questions or issues, please refer to the project requirements or contact the development team.

---

**Note**: This application is designed for demonstration purposes. For production use, additional security measures, error handling, and testing should be implemented.
