# ReturnIQ - Full-Stack DBMS Project

ReturnIQ is a full-stack return management and analytics system built for modern e-commerce and retail workflows. It provides real-time return tracking, verification workflows, and visual analytics.

## Project at a glance

- **Purpose:** Manage product returns and warranty claims through role-based customer, staff and administrator workflows.
- **Engineering focus:** React frontend, Express API, MySQL relational database, authentication and media uploads.
- **Project context:** Academic full-stack DBMS project; use demo records rather than real customer information.

### Technical documentation

| Guide | Contents |
| --- | --- |
| [Requirements](REQUIREMENTS.md) | Functional requirements and scope |
| [System architecture](SYSTEM_ARCHITECTURE.md) | Application architecture |
| [API requirements](API_REQUIREMENTS.md) | API design and requirements |
| [User workflows](USER_WORKFLOWS.md) | Customer, staff and admin flows |
| [DBMS demonstration](DBMS_DEMONSTRATION.sql) | SQL demonstration queries |
| [Progress notes](PROGRESS.md) | Project implementation progress |

[View engineering portfolio](https://koushnaik.github.io/Portfolio/)

---

## 🛠️ Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Recharts, Lucide Icons
- **Backend:** Node.js, Express.js (ES Modules)
- **Database:** MySQL 8.0+
- **Authentication & Security:** JWT (JSON Web Tokens), bcryptjs
- **Media & File Storage:** Cloudinary, Multer
- **Database GUI:** MySQL Workbench

---

## 📂 Project Structure

```
ReturnIQ/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js            # MySQL connection pool configuration
│   │   ├── controllers/         # Request handling logic
│   │   ├── middlewares/         # Auth, validation, error handlers
│   │   ├── routes/              # Express API route declarations
│   │   ├── app.js               # Express application middleware setup
│   │   └── server.js            # Server entrypoint and DB connection check
│   ├── .env.example             # Backend environment template
│   ├── .gitignore
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── assets/              # Static media assets
│   │   ├── components/          # Reusable UI widgets
│   │   ├── App.jsx              # Main dashboard view with Recharts demo
│   │   ├── index.css            # Tailwind CSS directives
│   │   └── main.jsx             # React DOM root entrypoint
│   ├── index.html
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   ├── .env.example             # Frontend environment template
│   ├── .gitignore
│   └── package.json
└── README.md
```

---

## 💻 Environment & Prerequisites (Apple Silicon Mac)

- **OS:** macOS (Apple Silicon arm64, e.g., M4)
- **Node.js:** v18+ (Detected: v24.11.1)
- **npm:** v9+ (Detected: 11.6.2)
- **Homebrew:** Installed (`/opt/homebrew`)
- **MySQL 8+:** Required
- **MySQL Workbench:** Recommended for database visualization and schema design

---

## 🚀 Getting Started

### 1. Database Setup (MySQL 8+)

If MySQL is not yet installed on your Mac:

```bash
# Install MySQL via Homebrew
brew install mysql

# Start the MySQL service
brew services start mysql

# Secure MySQL installation (set root password)
mysql_secure_installation
```

To install MySQL Workbench GUI:
```bash
brew install --cask mysqlworkbench
```

Create the application database:
```sql
CREATE DATABASE returniq CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

---

### 2. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create your `.env` configuration:
   ```bash
   cp .env.example .env
   ```
3. Update the values in `.env`:
   - `DB_USER`: Your MySQL username (typically `root`)
   - `DB_PASSWORD`: Your MySQL password
   - `DB_NAME`: `returniq_db`
   - `JWT_SECRET`: A secure random string
   - `CLOUDINARY_*`: Your Cloudinary credentials
4. Start the backend development server:
   ```bash
   npm run dev
   ```
   The backend will be available at: `http://localhost:5000` (Health Check: `http://localhost:5000/api/health`)

---

### 3. Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Create your `.env` configuration:
   ```bash
   cp .env.example .env
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   The frontend will be available at: `http://localhost:5173`

---

## 🔒 Security Best Practices

- Never commit `.env` files to source control.
- Ensure sensitive operations require JWT verification.
- Always hash passwords with `bcryptjs` before persisting to MySQL.
- Use parameterized SQL queries (`mysql2/promise`) to prevent SQL injection vulnerabilities.
