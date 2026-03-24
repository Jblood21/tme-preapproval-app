# TME Pre-Approval App

Pre-approval letter generation and realtor communication system for The Mortgage Expert (Alan Blood).

## Features

- **Automated Letter Generation**: Generates legally-reviewed pre-approval letters based on loan tier, program type, and borrower profile
- **Admin Dashboard**: Pipeline view of all loans with status indicators
- **Realtor Portal**: Mobile-friendly portal for realtors to download letters with custom pricing
- **Zapier Integration**: Webhook receiver for automatic loan data import from Arive
- **PDF Generation**: Professional letterhead with branding elements

## Tech Stack

- Next.js 14 (App Router)
- PostgreSQL via Neon (free tier)
- Prisma ORM
- NextAuth authentication
- pdf-lib for PDF generation
- Vercel Blob storage
- Tailwind CSS

---

## Deployment Instructions

### Step 1: Set Up Neon Database

1. Go to [neon.tech](https://neon.tech) and create a free account
2. Create a new project named "tme-preapproval"
3. Copy the connection string (it looks like: `postgresql://user:password@host/database?sslmode=require`)
4. Save this - you'll need it for the DATABASE_URL

### Step 2: Set Up Vercel

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub
2. Click "Add New Project"
3. Import this repository from GitHub
4. Before deploying, click "Environment Variables" and add these:

| Variable | Value | Notes |
|----------|-------|-------|
| DATABASE_URL | `postgresql://...` | Your Neon connection string from Step 1 |
| NEXTAUTH_SECRET | `[generate]` | Run `openssl rand -base64 32` to generate |
| NEXTAUTH_URL | `https://your-app.vercel.app` | Your Vercel domain (update after first deploy) |
| ZAPIER_SECRET | `[create]` | Make up a secure random string for Zapier |
| REALTOR_TOKEN_SECRET | `[generate]` | Run `openssl rand -base64 32` to generate |
| BLOB_READ_WRITE_TOKEN | `[from Vercel]` | See Step 3 below |
| CRON_SECRET | `[create]` | Make up a secure random string for cron jobs |

5. Click "Deploy"

### Step 3: Set Up Vercel Blob Storage

1. In your Vercel project dashboard, go to "Storage"
2. Click "Create Database" and select "Blob"
3. Name it "tme-pdfs" and create it
4. Copy the `BLOB_READ_WRITE_TOKEN` value
5. Go to Settings > Environment Variables and add it

### Step 4: Initialize the Database

After the first deployment:

1. Install Vercel CLI: `npm i -g vercel`
2. Link your project: `vercel link`
3. Pull environment variables: `vercel env pull .env.local`
4. Run database migration: `npx prisma migrate deploy`
5. Run seed script: `npx prisma db seed`

This creates two admin users:
- **alan@themortgageexpert.com** / ChangeMe123!
- **james@cfghomeloans.com** / ChangeMe123!

**IMPORTANT: Change these passwords after first login!**

### Step 5: Update NEXTAUTH_URL

1. After your first deploy, copy your Vercel URL (e.g., `https://tme-preapproval-app.vercel.app`)
2. Go to Vercel Settings > Environment Variables
3. Update `NEXTAUTH_URL` to your actual URL
4. Redeploy the app

---

## Connecting Zapier

### Webhook Endpoint

`POST https://your-app.vercel.app/api/webhooks/zapier`

### Headers Required

```
x-zapier-secret: [your ZAPIER_SECRET value]
Content-Type: application/json
```

### Payload Format

```json
{
  "ariveId": "123456",
  "borrowerFirstName": "John",
  "borrowerLastName": "Smith",
  "coBorrowerFirstName": "Mary",
  "coBorrowerLast": "Smith",
  "loanType": "Conventional",
  "approvalTier": "Pre-Underwritten Approved",
  "creditScoreDisplay": "770",
  "salesPrice": 450000,
  "baseLoanAmount": 360000,
  "downPaymentDollar": 90000,
  "downPaymentPercent": 20,
  "interestRate": 6.5,
  "propertyStreet": "1234 Main St",
  "propertyCity": "Salt Lake City",
  "propertyState": "UT",
  "propertyZip": "84101",
  "isTBD": false,
  "buyingAgentName": "Jane Realtor",
  "buyingAgentEmail": "jane@realty.com",
  "buyingAgentPhone": "801-555-1234",
  "homeSaleContingent": false,
  "appraisalWaiver": "None"
}
```

### Setting Up in Zapier

1. Create a new Zap with Arive as the trigger
2. Add a "Webhooks by Zapier" action
3. Choose "POST" request
4. Set URL to your webhook endpoint
5. Add header: `x-zapier-secret` with your secret value
6. Map Arive fields to the payload format above
7. Test and enable the Zap

---

## Usage Guide

### Admin Dashboard

1. Go to `/login` and sign in
2. View all loans in the pipeline at `/admin`
3. Click "View Details" on any loan to see full information
4. Use "Regenerate Letter" to create a new PDF version
5. Copy the "Realtor Portal Link" to share with realtors
6. Use the "Email Draft" section to quickly compose emails to realtors

### Realtor Portal

Realtors access their assigned loans via a unique URL with a signed token:

`https://your-app.vercel.app/realtor/[loanId]?token=[jwt]`

They can:
- View borrower and loan information
- Enter a custom offer price
- Download a letter generated with that price

---

## Approval Tiers

| Tier | Label | Letter Features |
|------|-------|-----------------|
| 3 | Pre-Underwritten Approved | Full credit/income verification, supporting docs, appraisal waiver option |
| 2 | Pre-Approved | Credit/income verified, standard closing conditions |
| 1 | Credit Pre-Qualified | Credit reviewed, income docs in process |

## Loan Types Supported

- Conventional
- FHA
- VA
- USDA
- Reverse Mortgage (different letter format)

---

## Troubleshooting

### "Unauthorized" on login
- Check that users were created by the seed script
- Verify DATABASE_URL is correct

### Webhook returns 401
- Check that `x-zapier-secret` header matches ZAPIER_SECRET env var

### PDF generation fails
- Verify BLOB_READ_WRITE_TOKEN is set correctly
- Check Vercel Blob storage is properly configured

### Realtor portal shows "Not Found"
- Token may be expired (90 days)
- Generate a new realtor link from the admin panel

---

## Support

For technical issues, contact James Blood.
For loan-related questions, contact Alan Blood at 801.706.2802.
