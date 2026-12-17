# Prior Approval for Travelling

A full-stack web application for managing prior approval requests for business travel. The portal supports a multi-level approval workflow with five distinct user roles.

## Architecture

- **Backend**: Django 6.1 + Django REST Framework (Python 3.14+)
- **Frontend**: React 18 + Vite + React Router 6
- **Database**: SQLite (default) / PostgreSQL (production)
- **API**: RESTful JSON APIs with Token Authentication

## User Roles

| Role | Description |
|------|-------------|
| **Employee** | Submits travel requests, views own requests |
| **Team Lead** | First level approval |
| **Monitoring & Control** | Second level approval |
| **Construction Manager** | Third level approval |
| **Admin** | System configuration, user management, dashboard |

## Approval Workflow

```
Employee Submit
     ↓
  Team Lead Approval
     ↓ (Approve)      ↓ (Reject)
  M&C Approval      Return to Employee
     ↓ (Approve)      ↓ (Reject)
  CM Approval       Return to Team Lead
     ↓ (Approve)      ↓ (Reject)
  Completed        Return to M&C
```

## Demo Accounts

| Username | Password | Role |
|----------|----------|------|
| admin | admin | Admin |
| tl | tl | Team Lead |
| mc | mc | Monitoring & Control |
| cm | cm | Construction Manager |
| employee | employee | Employee |

## Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+

### Backend Setup

```bash
cd backend

# Create virtual environment (recommended)
python -m venv venv
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run migrations
python manage.py migrate

# Seed demo data
python seed.py

# Start server
python manage.py runserver 0.0.0.0:8000
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

The React app runs at `http://localhost:3000` and proxies API calls to `http://localhost:8000/api/`.

## Features

### Employee
- View and create travel request forms with auto-filled employee data
- Submit requests for approval
- Track request status
- View approval timeline

### Approver (Team Lead / M&C / CM)
- View pending approvals with full travel details
- Approve or reject with comments
- See approval chain status

### Admin
- Dashboard with system-wide statistics
- Manage configurable dropdown options (companies, destinations, modes, accommodations, purposes)
- View all users and their roles

### Travel Request Form Fields
- **Name, Designation, Grade, Employee Code, Company Name, Section**: Auto-filled from login session
- **Purpose**: Free text field
- **Place/Site**: Configurable dropdown (admin-controlled)
- **Duration From/To**: Date picker (current or future dates)
- **Days**: Auto-calculated (Date To - Date From)
- **Mode of Travel**: Configurable dropdown (By Road, By Air, By Company Vehicle)
- **Accommodation**: Configurable dropdown (Self Stay, Company Stay)
- **Remarks**: Free text field

## API Endpoints

### Authentication
- `POST /api/auth/login/` - Login
- `POST /api/auth/logout/` - Logout

### Users
- `GET /api/users/` - List users
- `GET/PUT/PATCH /api/users/me/` - Current user
- `GET /api/users/me/profile/` - User profile
- `POST /api/users/me/change-password/` - Change password

### Travel Requests
- `GET/POST /api/travel/` - List/Create requests
- `GET/PUT/PATCH/DELETE /api/travel/{id}/` - CRUD
- `POST /api/travel/{id}/submit/` - Submit for approval
- `POST /api/travel/{id}/approve/` - Approve/Reject
- `GET /api/travel/my-approvals/` - Pending approvals for current user
- `GET /api/travel/dashboard/stats/` - Dashboard statistics
- `GET /api/travel/{id}/pdf/` - Printable PDF

### Configuration (Admin)
- `GET/POST /api/config/companies/` - Companies CRUD
- `GET/POST /api/config/purposes/` - Travel purposes CRUD
- `GET/POST /api/config/destinations/` - Destinations CRUD
- `GET/POST /api/config/modes/` - Travel modes CRUD
- `GET/POST /api/config/accommodations/` - Accommodation types CRUD

## Project Structure

```
Prior Approval for Travelling/
├── backend/               # Django project
│   ├── manage.py
│   ├── backend/           # Project config (settings, urls, wsgi)
│   │   ├── settings.py
│   │   ├── urls.py
│   │   ├── wsgi.py
│   │   └── asgi.py
│   ├── accounts/          # User/authentication app
│   ├── travel/            # Travel requests & approvals app
│   ├── config/            # Configurable dropdowns app
│   ├── seed.py            # Demo data seeder
│   ├── requirements.txt
│   └── db.sqlite3
├── frontend/              # React application
│   ├── public/
│   ├── src/
│   │   ├── api/           # API clients
│   │   ├── components/    # Shared components
│   │   ├── context/       # Auth context
│   │   ├── pages/         # Page components
│   │   ├── styles/        # CSS styles
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Production Deployment

For production:
1. Switch database to PostgreSQL: install `psycopg2-binary` and configure `DATABASES` in settings.py
2. Set `DEBUG = False`
3. Configure proper `SECRET_KEY` and `ALLOWED_HOSTS`
4. Set up static file serving with `whitenoise` or a CDN
5. Run `python manage.py collectstatic`
6. Use Gunicorn or uWSGI as WSGI server

## License

Internal use only.
