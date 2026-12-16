# CampusConnect — Student Opportunity Hub

> **Tagline:** Discover Opportunities. Build Skills. Shape Your Future.

CampusConnect is a full-stack serverless web application where college students discover verified internships, hackathons, workshops, certifications, webinars, and scholarships in one unified hub, while administrators curate and manage listings.

---

## Architecture Overview

```mermaid
flowchart LR
    User["Students & Admins (Browser)"] -->|HTTPS| CF["Amazon CloudFront CDN"]
    CF -->|Origin Access Control| S3["Amazon S3 (React + Vite Static Bundle)"]
    User -->|REST API + Cognito JWT| APIGW["Amazon API Gateway"]
    User -->|Sign Up / Sign In| Cognito["Amazon Cognito User Pool (Students & Admins)"]
    APIGW -->|Cognito Authorizer| Cognito
    APIGW --> Lambda["AWS Lambda (Node.js 20.x TypeScript)"]
    Lambda -->|Read / Write| DDB["Amazon DynamoDB (Opportunities, UserSaved, Profiles, Contacts)"]
    Lambda -->|Structured JSON Logs| CW["Amazon CloudWatch Logs"]
    APIGW -->|Access Logs| CW
```

### AWS Services Used

| Layer | AWS Service | Purpose |
| :--- | :--- | :--- |
| **Frontend Hosting & CDN** | **Amazon S3 + Amazon CloudFront** | Hosts the Vite React static bundle in a private S3 bucket served globally over HTTPS with CloudFront OAC and SPA fallback routing (`403/404 -> /index.html`). |
| **API Layer** | **Amazon API Gateway (REST)** | Exposes public and protected REST endpoints with CORS and a Cognito JWT Authorizer. |
| **Compute** | **AWS Lambda (Node.js 20.x)** | Stateless TypeScript handlers for opportunities CRUD, bookmarks, student profiles, and contact submissions. |
| **Database** | **Amazon DynamoDB** | On-demand NoSQL tables (`Opportunities`, `UserSaved`, `UserProfiles`, `Contacts`) with GSIs for category and domain queries. |
| **Authentication** | **Amazon Cognito** | User Pool with `Students` and `Admins` groups, email verification, and JWT claims. |
| **Observability** | **Amazon CloudWatch** | Structured JSON Lambda logs and API Gateway access logs (14-day retention). |

---

## Project Structure

```text
CampusConnect/
├── package.json                       # Root workspace scripts (dev, build, seed)
├── shared/
│   └── types.ts                       # Shared TypeScript domain models & constants
├── frontend/                          # React (Vite) + TypeScript + Tailwind CSS
│   ├── .env.example
│   └── src/
│       ├── components/                # Navbar, Footer, OpportunityCard, CategoryCards, etc.
│       ├── context/                   # AuthContext (Cognito + Demo), OpportunityContext
│       ├── pages/                     # Home, Explore, Details, Saved, About/Contact, Login, Student & Admin Dashboards
│       ├── services/                  # REST API client & Cognito auth wrapper
│       └── utils/                     # Deadline countdowns, eligibility matching, category styles
├── backend/                           # AWS Lambda handlers + Local API Server
│   └── src/
│       ├── db/                        # DynamoDB DocumentClient + local JSON adapter + seed dataset
│       ├── handlers/                  # opportunities.ts, saved.ts, profile.ts, contact.ts
│       ├── utils/                     # Cognito JWT parser, CloudWatch logger, validation, CORS responses
│       ├── seed.ts                    # DynamoDB seed script
│       └── localServer.ts             # Local HTTP server executing the exact Lambda handlers
└── infrastructure/
    ├── template.yaml                  # Complete AWS SAM / CloudFormation template
    ├── dynamodb-tables.json           # Standalone DynamoDB table schemas
    ├── cognito-config.json            # Cognito User Pool & Groups configuration
    ├── deploy-frontend.ps1            # Windows PowerShell S3 + CloudFront deploy script
    └── deploy-frontend.sh             # Bash S3 + CloudFront deploy script
```

---

## Implemented Features

### Public Website
- **Home Page**: Hero with search bar, "Explore Opportunities" CTA, 6 category cards, **Closing Soon** (≤ 7 days), Featured Opportunities, and Recently Added listings.
- **Explore Opportunities Page**: Grid/List toggle, keyword search, and filters for Category, Domain, Free/Paid, Mode (Online/Offline/Hybrid), Academic Year Eligibility, and Deadline (Upcoming / Closing Soon).
- **Opportunity Details Page**: Full metadata, verified external "Apply Now" link, Save Opportunity toggle, eligibility match badge, and related opportunities.
- **Saved Opportunities Page**: Bookmark management (prompts sign-in if unauthenticated).
- **About & Contact Page**: Mission, AWS architecture summary, and working Contact/Feedback form (`POST /contact`).

### Student Area (Protected)
- **Student Dashboard**: Opportunities discovered count, saved opportunities count, upcoming deadlines tracker, recently viewed opportunities, personalized recommendations, and Profile & Preferences editor (year of study, preferred domains/categories, deadline reminder toggle).

### Admin Area (Protected — `Admins` Group)
- **Admin Dashboard**: Add, edit, and delete opportunities, mark/unmark Featured listings, inline deadline updates, and search/filter management table.

---

## Running Locally

### Prerequisites
- Node.js 20+ and npm 10+

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Start Full-Stack Local Dev Environment
Runs the **local Lambda HTTP server** (`http://localhost:4000`) backed by an auto-seeded local JSON store (`backend/.local-db.json`) AND the **Vite React frontend** (`http://localhost:5173`):

```bash
npm run dev
```

- Open `http://localhost:5173` in your browser.
- On the **Sign In** page, you can use **Quick Local Demo Sign-In** (`Demo Student` or `Demo Admin`) or register a new local student account.

---

## Deploying to AWS

### Prerequisites
- AWS CLI v2 configured (`aws configure`)
- AWS SAM CLI installed (`sam --version`)

### 1. Build Backend & Deploy AWS Infrastructure (SAM)
This provisions DynamoDB tables, Cognito User Pool + `Students` / `Admins` groups, API Gateway, Lambda functions, CloudWatch log groups, S3 bucket, and CloudFront distribution:

```bash
npm run build:backend
sam deploy --template-file infrastructure/template.yaml \
  --stack-name campusconnect-prod \
  --capabilities CAPABILITY_IAM \
  --resolve-s3
```

Note the stack outputs printed at the end:
- `ApiEndpointUrl`
- `CloudFrontUrl`
- `CloudFrontDistributionId`
- `FrontendBucketName`
- `CognitoUserPoolId`
- `CognitoClientId`

### 2. Seed DynamoDB Opportunities Table
```bash
OPPORTUNITIES_TABLE=campusconnect-opportunities-prod AWS_REGION=us-east-1 npm run seed
```

### 3. Create an Admin User in Cognito
```bash
aws cognito-idp admin-add-user-to-group \
  --user-pool-id <CognitoUserPoolId> \
  --username <admin-email@example.com> \
  --group-name Admins
```

### 4. Configure Frontend Production Environment & Deploy to S3 + CloudFront
Create `frontend/.env.production`:
```env
VITE_API_BASE_URL=<ApiEndpointUrl>
VITE_USE_MOCK_AUTH=false
VITE_AWS_REGION=us-east-1
VITE_COGNITO_USER_POOL_ID=<CognitoUserPoolId>
VITE_COGNITO_CLIENT_ID=<CognitoClientId>
```

Then run the deploy script:
- **PowerShell (Windows):**
  ```powershell
  .\infrastructure\deploy-frontend.ps1 -BucketName <FrontendBucketName> -DistributionId <CloudFrontDistributionId>
  ```
- **Bash (macOS/Linux):**
  ```bash
  ./infrastructure/deploy-frontend.sh <FrontendBucketName> <CloudFrontDistributionId>
  ```

Visit `CloudFrontUrl` to access the live HTTPS deployment!

---

## API Reference

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/opportunities` | Public | List & filter opportunities (`search`, `category`, `domain`, `type`, `mode`, `eligibility`, `deadlineFilter`, `featuredOnly`) |
| `GET` | `/opportunities/{id}` | Public | Get full opportunity details |
| `POST` | `/opportunities` | Admin | Create a new opportunity |
| `PUT` | `/opportunities/{id}` | Admin | Update opportunity fields or deadline |
| `PATCH` | `/opportunities/{id}/feature` | Admin | Toggle `isFeatured` flag |
| `DELETE` | `/opportunities/{id}` | Admin | Delete an opportunity |
| `GET` | `/saved` | Student/Admin | List authenticated user's saved opportunities |
| `POST` | `/saved` | Student/Admin | Bookmark an opportunity |
| `DELETE` | `/saved/{opportunityId}` | Student/Admin | Remove a bookmark |
| `GET` | `/profile` | Student/Admin | Fetch student profile & preferences |
| `PUT` | `/profile` | Student/Admin | Update year of study, preferred domains/categories |
| `POST` | `/profile/views` | Student/Admin | Record recently viewed opportunity |
| `POST` | `/contact` | Public | Submit contact / feedback form |
