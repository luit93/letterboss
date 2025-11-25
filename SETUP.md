# LetterBoss Setup Guide

## Prerequisites

- Node.js 18+ installed
- Firebase account and project
- npm or yarn package manager

## Step 1: Firebase Project Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project (or use existing)
3. Enable the following services:
   - **Authentication**: Enable Email/Password sign-in method
   - **Firestore Database**: Create database in production mode
   - **Storage**: Enable Firebase Storage
     - If you get an error, ensure billing account is linked (required even for free tier)
     - Alternative: Create bucket manually via [Cloud Console](https://console.cloud.google.com/storage)
   - **Functions**: Enable Cloud Functions (Blaze plan required for scheduled functions)

## Step 2: Get Firebase Configuration

1. In Firebase Console, go to Project Settings (gear icon)
2. Scroll down to "Your apps" section
3. Click on Web app icon (`</>`) to add a web app
4. Copy the Firebase configuration object

## Step 3: Install Dependencies

```bash
# Install main app dependencies
npm install

# Install functions dependencies
cd functions
npm install
cd ..
```

## Step 4: Configure Environment Variables

1. Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

2. Edit `.env` and add your Firebase configuration:

```
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## Step 5: Deploy Firestore Rules and Indexes

```bash
# Make sure you're logged into Firebase CLI
firebase login

# Initialize Firebase (if not already done)
firebase init

# Deploy Firestore rules and indexes
firebase deploy --only firestore:rules,firestore:indexes
```

## Step 6: Deploy Storage Rules

```bash
firebase deploy --only storage
```

## Step 7: Set Up Email Notifications (Optional)

1. **For Gmail:**
   - Go to your Google Account settings
   - Enable 2-Step Verification
   - Generate an App Password: https://support.google.com/accounts/answer/185833
   - Use the app password (not your regular password)

2. **Configure email in Firebase Functions:**
   ```bash
   firebase functions:config:set email.user="your_email@gmail.com" email.password="your_app_password"
   ```

   Or set environment variables in Firebase Console:
   - Go to Functions > Configuration
   - Add environment variables:
     - `EMAIL_USER`: your email address
     - `EMAIL_PASSWORD`: your app password

3. **Deploy Functions:**
   ```bash
   cd functions
   npm run build
   cd ..
   firebase deploy --only functions
   ```

## Step 8: Run Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`

## Step 9: Build and Deploy to Firebase Hosting

```bash
# Build the app
npm run build

# Deploy to Firebase Hosting
firebase deploy --only hosting
```

Your app will be available at: `https://your-project-id.web.app`

## Step 10: First Login

1. Open your deployed app
2. Enter your email and password
3. The app will automatically create an account for you
4. Start uploading letters!

## Adding Multiple Users

To add your assistant as a user:

1. They can simply log in with their email and password
2. The app will create an account automatically
3. Both users will see all letters (currently shared - you can modify Firestore rules if you want separate data per user)

## Troubleshooting

### Email Notifications Not Working

1. Check that Cloud Functions are deployed: `firebase functions:list`
2. Check function logs: `firebase functions:log`
3. Verify email credentials are set correctly
4. Make sure you're on Firebase Blaze plan (required for scheduled functions)

### File Upload Issues

1. Check Storage rules are deployed
2. Verify file size is under 10MB
3. Check browser console for errors

### Authentication Issues

1. Verify Email/Password is enabled in Firebase Authentication
2. Check that your `.env` file has correct Firebase config
3. Make sure you've deployed Firestore rules

## Customization

### Adding More States

Edit `src/components/UploadModal.tsx` and `src/components/LetterTable.tsx`:
- Find the `STATES` array
- Add your states

### Adding More Issue Categories

Edit the same files:
- Find the `ISSUE_CATEGORIES` array
- Add your categories

### Changing Notification Schedule

Edit `functions/src/index.ts`:
- Find the schedule: `"0 9 * * *"` (9 AM daily)
- Modify using cron syntax: https://crontab.guru/

## Support

For issues or questions, check the Firebase Console logs or browser console for error messages.

