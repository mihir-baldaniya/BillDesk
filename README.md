# BillQuick

A responsive business management web application built with the MERN stack. BillQuick helps businesses organize their profiles, products, services, clients and expenses in one place, with invoicing as the next major development milestone.

![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-REST_API-000000?logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Google_Auth-FFCA28?logo=firebase&logoColor=black)
![Status](https://img.shields.io/badge/Status-In_Development-7CA9C2)

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Application Architecture](#application-architecture)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [API Overview](#api-overview)
- [Data Storage and Security](#data-storage-and-security)
- [Development Roadmap](#development-roadmap)
- [Troubleshooting](#troubleshooting)
- [License](#license)

## Features

### Authentication and Accounts

- Register and sign in with an email address and password.
- Google authentication through Firebase.
- JWT-based application sessions.
- Secure password hashing with bcrypt.
- Link a Google account, set or change a password, and manage profile information.
- Welcome email for new manual registrations.

### Business Profile

- Create and manage business information.
- Upload business logos and signatures.
- Configure tax, address and payment information.
- Set default currency, invoice language and document preferences.

### Products and Services

- Add, view, update and delete products and services.
- Manage product names, prices, images, units, taxes and HSN/SAC codes.
- Search records and navigate through paginated results.
- Responsive desktop table and mobile detail view.

### Client Management

- Add and maintain client contact and business information.
- Manage addresses, country, state and GST details.
- Search, paginate, view, update and delete client records.
- Account-specific client access.

### Expense Management

- Record expenses with title, amount, category, date, payment method and notes.
- View total expenses, current-month expenses and transaction count.
- Search and filter expenses by category and date.
- Manage expense records using desktop and mobile layouts.
- Access expenses from Settings.

### Settings and Support

- Business and account settings.
- Privacy policy page.
- Contact support form and email notifications.

### Responsive User Interface

- Desktop, tablet and mobile layouts.
- Consistent blue and white theme with the primary color `#7CA9C2`.
- Feature-specific CSS and reusable UI components.
- Loading, empty, error and confirmation states.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript |
| UI | CSS, React Bootstrap, React Icons, Motion |
| Routing | React Router DOM |
| API communication | Axios |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (JWT), bcrypt, Firebase Authentication |
| Google token verification | Firebase Admin SDK |
| Image storage | Cloudinary |
| Email | Nodemailer, SMTP, HTML email templates |
| Configuration | dotenv, Vite environment variables |

## Project Structure

The repository is organized into two independent applications. The backend follows an MVC-style structure, while the frontend uses feature-based (domain) architecture.

> The tree below documents the known BillQuick structure and a recommended placement for supporting files. Exact names of supporting files and directories should be checked against the local repository before publication; the complete repository was not available when this document was prepared. Invoices are planned and are not shown as an implemented feature directory.

```text
BillDesk/
├── Backend/
│   ├── config/
│   │   ├── dbConnect.js
│   │   ├── firebaseAdmin.js
│   │   └── cloudinary.js
│   ├── constants/
│   │   ├── invoiceOptions.js
│   │   └── expenseOptions.js
│   ├── controllers/
│   │   ├── user.js
│   │   ├── details.js
│   │   ├── item.js
│   │   ├── client.js
│   │   ├── expense.js
│   │   └── support.js
│   ├── middleware/
│   │   ├── verifyToken.js
│   │   └── verifyFirebaseToken.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Details.js
│   │   ├── Item.js
│   │   ├── Client.js
│   │   └── Expense.js
│   ├── routes/
│   │   ├── user.js
│   │   ├── details.js
│   │   ├── item.js
│   │   ├── client.js
│   │   ├── expense.js
│   │   └── support.js
│   ├── services/
│   │   ├── welcomeEmailService.js
│   │   └── supportEmailService.js
│   ├── templates/
│   │   └── (HTML email templates)
│   ├── utils/
│   │   └── encryption.js
│   ├── .env.example
│   ├── .gitignore
│   ├── index.js
│   ├── package.json
│   └── package-lock.json
│
├── Frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── layouts/
│   │   │   │   └── Home.jsx
│   │   │   ├── routes/
│   │   │   │   └── ProtectedRoute.jsx
│   │   │   ├── components/
│   │   │   │   └── StoreNavbar.jsx
│   │   │   └── styles/
│   │   │       └── Navbar.css
│   │   ├── assets/
│   │   │   └── images/
│   │   │       └── NAV-TYPO.png
│   │   ├── config/
│   │   │   └── firebase.js
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   │   ├── pages/
│   │   │   │   │   ├── LoginPage.jsx
│   │   │   │   │   └── RegisterPage.jsx
│   │   │   │   ├── services/
│   │   │   │   │   └── auth.js
│   │   │   │   └── styles/
│   │   │   │       ├── LoginPage.css
│   │   │   │       └── RegisterPage.css
│   │   │   ├── dashboard/
│   │   │   │   ├── pages/
│   │   │   │   │   └── DashboardPage.jsx
│   │   │   │   ├── components/
│   │   │   │   │   └── ShareAppModal.jsx
│   │   │   │   └── styles/
│   │   │   │       └── DashboardPage.css
│   │   │   ├── business/
│   │   │   │   ├── pages/
│   │   │   │   │   ├── BusinessSetupPage.jsx
│   │   │   │   │   └── BusinessProfilePage.jsx
│   │   │   │   └── styles/
│   │   │   │       ├── BusinessSetupPage.css
│   │   │   │       └── BusinessProfilePage.css
│   │   │   ├── items/
│   │   │   │   ├── pages/
│   │   │   │   │   └── ItemsPage.jsx
│   │   │   │   ├── components/
│   │   │   │   │   ├── ItemTable.jsx
│   │   │   │   │   └── ItemForm.jsx
│   │   │   │   ├── services/
│   │   │   │   │   └── itemApi.js
│   │   │   │   └── styles/
│   │   │   │       ├── ItemsPage.css
│   │   │   │       ├── ItemTable.css
│   │   │   │       └── ItemForm.css
│   │   │   ├── clients/
│   │   │   │   ├── pages/
│   │   │   │   │   └── ClientsPage.jsx
│   │   │   │   ├── components/
│   │   │   │   │   ├── ClientTable.jsx
│   │   │   │   │   └── ClientForm.jsx
│   │   │   │   ├── services/
│   │   │   │   │   └── clientApi.js
│   │   │   │   └── styles/
│   │   │   │       ├── ClientsPage.css
│   │   │   │       ├── ClientTable.css
│   │   │   │       └── ClientForm.css
│   │   │   ├── expenses/
│   │   │   │   ├── pages/
│   │   │   │   │   └── ExpensesPage.jsx
│   │   │   │   ├── components/
│   │   │   │   │   ├── ExpenseSummary.jsx
│   │   │   │   │   ├── ExpenseTable.jsx
│   │   │   │   │   ├── ExpenseFilters.jsx
│   │   │   │   │   └── ExpenseForm.jsx
│   │   │   │   ├── services/
│   │   │   │   │   └── expenseApi.js
│   │   │   │   └── styles/
│   │   │   │       └── (expense-specific CSS)
│   │   │   └── settings/
│   │   │       ├── pages/
│   │   │       │   ├── SettingsPage.jsx
│   │   │       │   └── PrivacyPolicyPage.jsx
│   │   │       ├── components/
│   │   │       │   └── ContactSupportModal.jsx
│   │   │       ├── services/
│   │   │       │   └── (support API service)
│   │   │       └── styles/
│   │   │           ├── SettingsPage.css
│   │   │           ├── PrivacyPolicyPage.css
│   │   │           └── ContactSupportModal.css
│   │   ├── shared/
│   │   │   ├── components/
│   │   │   │   ├── PageTransition.jsx
│   │   │   │   ├── NotFoundPage.jsx
│   │   │   │   ├── ConfirmModal.jsx
│   │   │   │   ├── DetailsModal.jsx
│   │   │   │   └── Pagination.jsx
│   │   │   └── styles/
│   │   │       ├── ConfirmModal.css
│   │   │       ├── DetailsModal.css
│   │   │       └── Pagination.css
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── vite.config.js
│   ├── eslint.config.js
│   ├── package.json
│   └── package-lock.json
│
├── .gitignore
└── README.md
```

Local `node_modules/`, `.env` and generated build outputs are intentionally omitted.

### Backend organization

| Directory | Responsibility |
| --- | --- |
| `config/` | Database and external service configuration |
| `constants/` | Shared values and allowed options |
| `controllers/` | Request handling and business logic |
| `middleware/` | Authentication and request processing |
| `models/` | Mongoose schemas and database models |
| `routes/` | Express API route definitions |
| `services/` | Reusable services, including email delivery |
| `templates/` | HTML email content |
| `utils/` | Reusable helper functions |

### Frontend organization

| Directory | Responsibility |
| --- | --- |
| `app/` | Application layouts, navigation and route protection |
| `assets/` | Static images and branding assets |
| `config/` | Client-side Firebase configuration |
| `features/` | Independent business modules |
| `shared/` | Reusable components and common styles |

Each feature keeps its pages, components, API services and styles together where applicable. Shared confirmation dialogs, detail popups and pagination can be reused across modules instead of duplicating their styling.

## Application Architecture

```text
React / Vite Frontend
         |
         | HTTP requests (Axios)
         v
Express REST API
         |
         v
Authentication Middleware
         |
         v
Controllers and Services
         |
         v
Mongoose Models
         |
         v
MongoDB
```

Firebase handles Google sign-in and token verification. Cloudinary provides image storage, and Nodemailer sends application emails.

## Getting Started

### Prerequisites

- Git
- Node.js and npm (use a version compatible with both package manifests)
- MongoDB locally or a MongoDB Atlas connection
- Firebase project with Google sign-in enabled
- Cloudinary account for image uploads
- SMTP credentials for application emails

### 1. Clone the repository

Replace the example GitHub username and repository name with the actual repository.

```cmd
git clone https://github.com/YOUR_USERNAME/BillDesk.git
cd BillDesk
```

### 2. Configure the backend

From the project root:

```cmd
cd Backend
npm install
```

Create a local `.env` file and configure it using the environment variable reference below. If an example file has been provided, copy it first.

```cmd
copy .env.example .env
```

Start the backend:

```cmd
npm start
```

Default backend URL: [http://localhost:3000](http://localhost:3000).

### 3. Configure the frontend

Open a second terminal at the project root:

```cmd
cd Frontend
npm install
```

Create a frontend `.env` file (or copy the example if present) and configure Firebase and the API URL.

```cmd
copy .env.example .env
npm run dev
```

Default frontend URL: [http://localhost:5173](http://localhost:5173).

### 4. Build the frontend

```cmd
cd Frontend
npm run build
```

Preview the production build locally:

```cmd
npm run preview
```

Vite normally places the production build in `Frontend/dist/`.

## Environment Variables

Keep actual credentials in local environment files or the hosting provider's secret configuration. Commit only placeholder `.env.example` files.

The following examples use known application variable names where available. Cloudinary, SMTP and encryption variable names must match the existing configuration modules; the examples for those services are illustrative.

### Backend — `Backend/.env.example`

```dotenv
# Server
PORT=3000
FRONTEND_URL=http://localhost:5173

# MongoDB
DATABASE_URL=mongodb://127.0.0.1:27017/billdesk

# JWT
PRIVATE_KEY=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=24h

# Firebase Admin
FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_CLIENT_EMAIL=your_firebase_service_account_email
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY\n-----END PRIVATE KEY-----\n"

# Encryption
ENCRYPTION_KEY=replace_with_64_hex_characters

# Cloudinary (match config/cloudinary.js)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# SMTP (match the existing mail configuration)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

For local MongoDB, make sure the MongoDB service is running. If using Atlas, replace `DATABASE_URL` with the appropriate connection string.

Generate strong secrets for a new development environment using Node.js:

```cmd
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Run this separately for each independent secret. Do not replace an existing encryption key without a migration plan for the previously encrypted data.

### Frontend — `Frontend/.env.example`

```dotenv
# API
VITE_API_URL=http://localhost:3000

# Firebase Web SDK
VITE_FIREBASE_API_KEY=your_firebase_web_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id

# Application
VITE_APP_VERSION=0.1.0
```

Use the web application configuration supplied by your Firebase project. The example version is illustrative.

**Important:** Variables prefixed with `VITE_` are exposed to the browser. Never put server-side credentials, database connection strings, SMTP passwords or private encryption keys in frontend variables.

## API Overview

The development API runs at `http://localhost:3000`. The following is an overview of the available functions, not a complete route contract. Check the Express route files for exact HTTP methods, endpoint paths and middleware.

### Authentication

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/user/register` | Create an email/password account |
| POST | `/user/login` | Sign in with email and password |
| POST | `/user/myprofile` | Retrieve the authenticated user's profile |

Other authentication operations include Google sign-in, account linking, setting a password, changing a password, profile updates and account deactivation.

### Application modules

| Module | Operations |
| --- | --- |
| Business profile | Create, retrieve and update business information; obtain invoice preferences |
| Products and services | Create, list, search, update and delete items |
| Clients | Create, list, search, update and delete clients |
| Expenses | Create, list, filter, summarize, update and delete expenses |
| Contact support | Send a message to the support team |

### Example response

```json
{
  "status": true,
  "message": "User registered successfully",
  "token": "<jwt>",
  "data": {
    "_id": "<user_id>",
    "name": "Example User",
    "email": "user@example.com"
  }
}
```

### Frontend routes

| Path | Page |
| --- | --- |
| `/` | Dashboard |
| `/login` | Login |
| `/register` | Account registration |
| `/business-setup` | Initial business setup |
| `/business-profile` | Business profile |
| `/items` | Products and services |
| `/clients` | Client management |
| `/settings` | Settings |
| `/settings/expenses` | Expenses |
| `/settings/privacy-policy` | Privacy policy (confirm route in App.jsx) |

## Data Storage and Security

The application uses MongoDB to persist user and business records. Records associated with a business account use the authenticated user's identity for ownership.

| Model | Responsibility |
| --- | --- |
| User | Account information and authentication |
| Details | Business profile and invoice preferences |
| Item | Products and services |
| Client | Client contact and business information |
| Expense | Business expense transactions |

Security design includes:

- bcrypt password hashing rather than plaintext password storage.
- JWT verification for private operations and Firebase ID token verification for Google authentication.
- Account ownership checks for protected records.
- AES-256-GCM encryption for selected sensitive fields where implemented.
- Environment variables for server-side credentials.
- Request validation and duplicate-record handling.

These describe the application design, not an independent security audit. Production deployments also require HTTPS, correct access control, protected secrets, and secure configuration of the database and third-party services.

### Git ignore recommendations

The root `.gitignore` should exclude dependencies, credentials and generated output. For example:

```gitignore
node_modules/
dist/
build/
coverage/

.env
.env.*
!.env.example

*.log
*.pem
*.key
firebase-service-account*.json
serviceAccountKey.json

.DS_Store
Thumbs.db
```

Review staged files before pushing. Never commit real credentials, customer data, or database exports. If a credential was already committed, rotate it; ignoring a file does not remove it from Git history.

## Development Roadmap

BillQuick is under active development.

- [x] Email/password and Google authentication
- [x] Business profile management
- [x] Products and services
- [x] Client management
- [x] Expense management
- [x] Settings and privacy policy
- [x] Contact support and welcome email integration
- [ ] Invoice creation and management
- [ ] Invoice PDF generation and sharing
- [ ] Payment recording and invoice status
- [ ] Business reports and analytics
- [ ] Recurring invoices and inventory management
- [ ] Free and Pro subscription features

Completed entries represent modules developed so far, not a statement that every integration has passed end-to-end testing.

## Troubleshooting

| Issue | What to check |
| --- | --- |
| MongoDB connection refused | Start the local MongoDB service or verify the Atlas connection and access settings. |
| Registration returns HTTP 500 | Review the backend terminal, database validation, JWT configuration and email integration. |
| Google authentication fails | Check Firebase web configuration, Admin credentials, enabled Google provider and authorized domains. |
| Frontend cannot reach the API | Verify `VITE_API_URL`, backend port and permitted frontend origin. |
| Welcome email not delivered | Review SMTP credentials, service logs and the recipient's spam folder. |
| Import or build errors | Check file names and relative paths, including capitalization after moving feature files. |

Restart the relevant development server after changing environment variables.

## License

No license has been specified for this project. Add a LICENSE file if you intend to distribute the source under an open-source license.

---

**BillQuick** · Business management made simpler.
