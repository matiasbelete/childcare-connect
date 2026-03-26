# Children Management System

A full-stack web application for managing children records in a care facility. Built with React, Node.js/Express, and MySQL.

---

## Features

### Authentication
- Admin registration and login with JWT
- Profile management (name, email, password, profile picture)

### Children Records
- Register new children with full details:
  - Name, age, sex, date of registration
  - Origin / where they came from
  - Reason for admission
  - Additional description
  - Profile photo
- Edit existing records
- Mark children as departed (with date and reason)
- Delete records
- Upload multiple photos per child (gallery)

### Table & Filtering
- Live search by name or origin
- Filter by status, gender, origin, and joined year
- Sortable columns (click any header)
- Server-side pagination with configurable page size (5 / 10 / 25 / 50)

### Dashboard & KPIs
- Total, active, and departed children counts
- Retention rate
- Gender distribution pie chart
- Age group bar chart
- Monthly registrations line chart
- Top origins horizontal bar chart

### Excel Export
- Export filtered data to a styled `.xlsx` file

---

## Tech Stack

| Layer    | Technology                        |
|----------|-----------------------------------|
| Frontend | React 18, Vite, Recharts          |
| Backend  | Node.js, Express                  |
| Database | MySQL 8                           |
| Auth     | JWT, bcryptjs                     |
| Upload   | Multer                            |
| Excel    | excel4node                        |

---

## Project Structure

```
children-management-system/
├── client/                  # React frontend (Vite)
│   └── src/
│       ├── components/      # Navbar, Modals, ProtectedLayout
│       ├── context/         # AuthContext
│       ├── pages/           # Login, Register, Dashboard, Children, ChildView, Profile
│       ├── api.js           # Axios instance
│       └── index.css        # Global styles
└── server/                  # Node.js backend
    ├── middleware/           # JWT auth middleware
    ├── routes/              # auth.js, children.js
    ├── uploads/             # Uploaded images (gitignored)
    ├── db.js                # MySQL pool + auto table creation
    └── index.js             # Express entry point
```

---

## Getting Started

### Prerequisites
- Node.js v18+
- MySQL 8+

### 1. Clone the repository

```bash
git clone <repository-url>
cd children-management-system
```

### 2. Configure the server

Create `server/.env`:

```env
PORT=5000
DB_HOST=localhost
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
DB_NAME=children_mgmt
JWT_SECRET=your_secret_key
```

> The database and all tables are created automatically when the server starts.

### 3. Install dependencies

```bash
# Server
cd server
npm install

# Client
cd ../client
npm install
```

### 4. Run the application

```bash
# Start server (from /server)
npm run dev

# Start client (from /client)
npm run dev
```

- Server runs on: `http://localhost:5000`
- Client runs on: `http://localhost:5173`

---

## API Endpoints

### Auth — `/api/auth`
| Method | Endpoint       | Description              | Auth |
|--------|----------------|--------------------------|------|
| POST   | /register      | Create admin account     | No   |
| POST   | /login         | Login                    | No   |
| GET    | /me            | Get current admin        | Yes  |
| PUT    | /profile       | Update name/email        | Yes  |
| PUT    | /password      | Change password          | Yes  |
| PUT    | /avatar        | Upload profile picture   | Yes  |

### Children — `/api/children` (all require auth)
| Method | Endpoint              | Description                    |
|--------|-----------------------|--------------------------------|
| GET    | /                     | List with filters & pagination |
| GET    | /stats                | Dashboard KPI data             |
| GET    | /:id                  | Get single child               |
| POST   | /                     | Register new child             |
| PUT    | /:id                  | Update child                   |
| PATCH  | /:id/depart           | Mark as departed               |
| DELETE | /:id                  | Delete child                   |
| GET    | /export/excel         | Export to Excel                |
| GET    | /:id/photos           | Get gallery photos             |
| POST   | /:id/photos           | Upload gallery photos          |
| DELETE | /photos/:photoId      | Delete a gallery photo         |

---

## Environment Variables

| Variable     | Description                        |
|--------------|------------------------------------|
| PORT         | Server port (default: 5000)        |
| DB_HOST      | MySQL host (default: localhost)    |
| DB_USER      | MySQL username                     |
| DB_PASSWORD  | MySQL password                     |
| DB_NAME      | Database name                      |
| JWT_SECRET   | Secret key for signing JWT tokens  |

---

## Notes

- Uploaded images are stored in `server/uploads/` and served as static files at `/uploads/`
- The `uploads/` folder should be added to `.gitignore`
- JWT tokens expire after 8 hours
- Maximum upload size: 5MB per image (3MB for profile pictures)
