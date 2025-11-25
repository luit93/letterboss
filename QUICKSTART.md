# Quick Start Guide

## 1. Install Dependencies

```bash
npm install
cd functions && npm install && cd ..
```

## 2. Set Up Firebase

1. Create a `.env` file in the root directory with your Firebase config:
```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

2. Deploy Firestore rules and indexes:
```bash
firebase deploy --only firestore:rules,firestore:indexes
```

3. Deploy Storage rules:
```bash
firebase deploy --only storage
```

## 3. Run Locally

```bash
npm run dev
```

Visit `http://localhost:5173`

## 4. First Login

- Enter any email and password
- The app will create an account automatically
- Start uploading letters!

## 5. Deploy to Production

```bash
npm run build
firebase deploy --only hosting
```

## Email Notifications (Optional)

To enable email notifications for overdue letters:

1. Set up email credentials:
```bash
firebase functions:config:set email.user="your_email@gmail.com" email.password="your_app_password"
```

2. Deploy functions:
```bash
cd functions
npm run build
cd ..
firebase deploy --only functions
```

**Note:** You need Firebase Blaze plan for scheduled functions (pay-as-you-go, very affordable for personal use).

## Features

✅ Upload letters with attachments (PDF, images, documents)
✅ Search and filter by state, department, category, status, date
✅ Track expected response/action/resolution dates
✅ Add responses to letters
✅ Mark cases as resolved
✅ Email notifications for overdue dates (optional)
✅ Clean, responsive UI
✅ Works on all devices via browser

## Need Help?

Check `SETUP.md` for detailed setup instructions.

