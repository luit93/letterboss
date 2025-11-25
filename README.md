# LetterBoss - Government Letter Tracker

A web application to track letters sent to government bodies in Assam, with search, filtering, and notification capabilities.

## Features

- 📝 Track letters with metadata (recipient, department, issue category, location, etc.)
- 📎 Upload and store letter attachments (PDF, images, documents)
- 🔍 Search and filter letters by multiple criteria
- 📊 View letters in a paginated table format
- 📧 Email notifications for overdue expected dates
- 👥 Multi-user support (you and your assistant)

## Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Backend**: Firebase (Firestore, Storage, Functions, Auth)
- **Icons**: Lucide React

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set up Firebase:
   - Create a `.env` file with your Firebase config:
   ```
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```

3. Deploy Firestore rules and indexes:
```bash
firebase deploy --only firestore:rules,firestore:indexes
```

4. Deploy Storage rules:
```bash
firebase deploy --only storage
```

5. Deploy Functions:
```bash
firebase deploy --only functions
```

6. Run development server:
```bash
npm run dev
```

7. Build for production:
```bash
npm run build
```

8. Deploy to Firebase Hosting:
```bash
firebase deploy --only hosting
```

## Project Structure

```
letterboss/
├── src/
│   ├── components/     # React components
│   ├── lib/           # Firebase config and utilities
│   ├── types/         # TypeScript types
│   ├── App.tsx        # Main app component
│   └── main.tsx       # Entry point
├── functions/         # Cloud Functions for notifications
└── public/            # Static assets
```

