# Scripts

This directory contains utility scripts for managing the Firebase backend.

## Seed Data Script

**Purpose**: Populate Firestore with mock data for development and testing.

### Setup

1. Ensure your Firebase Admin credentials are configured
2. Set the required environment variables:
   - `FIREBASE_SERVICE_ACCOUNT_KEY` - Your Firebase service account JSON (as string)
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID` - Your Firebase project ID
   - The script loads `.env.local` automatically, so you can keep these values there.
   - Use a single-line JSON value and keep `\\n` line breaks in `private_key`.

### Usage

```bash
npm run seed
```

### What it creates

- **Users** (8 sample users)
  - Vendors across all 5 Brazil regions
  - 2 instructors
  - 1 regular member
  - Each user has a `nucleo_local` field indicating their local núcleo

- **Stores** (6 sample stores)
  - Arte em Crochê da Maria (Sudeste - Artesanato)
  - Sabores da Terra (Sul - Alimentos Orgânicos)
  - Artesanato Amazônico (Norte - Artesanato)
  - Delícias do Cerrado (Centro-Oeste - Alimentos Regionais)
  - Moda Nordestina (Nordeste - Vestuário)
  - 1 pending store for testing approval flow

- **Products** (12 sample products)
  - Handicrafts, clothing, food products
  - Distributed across all stores
  - With proper ratings, tags, and regional data

- **Courses** (7 sample courses)
  - Financial Management, Digital Marketing, Photography
  - Pricing, Sales Strategies, Customer Service
  - 1 pending course for testing approval flow
  - Realistic enrollment counts and ratings

- **Course Modules** (4 sample modules with lessons)
  - For Financial Management and Digital Marketing courses
  - Each module contains 2 lessons with duration

- **Enrollments** (7 sample enrollments)
  - Users enrolled in various courses
  - Different progress levels (0%, 25%, 45%, 60%, 100%)
  - Realistic enrollment and access dates

### Customizing

Edit `seed-data.ts` to:
- Add more sample data
- Change regions, núcleos, or categories
- Modify prices, ratings, or descriptions
- Add additional collections
- Adjust enrollment progress

### Clearing Data

To clear all seeded data, use Firebase Console or create a cleanup script.

### Notes

- All stores except one are pre-approved (`status: 'approved'`)
- All products are approved and active
- Most courses are approved, one is pending
- Users have realistic badges and núcleo assignments
- Products include regional tags and proper store associations

