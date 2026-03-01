# Firebase Setup Guide for SafeDose

## Step 1: Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project"
3. Enter project name (e.g., "SafeDose")
4. Click "Create project"
5. Wait for the project to be created

## Step 2: Enable Authentication

1. In the Firebase Console, go to **Build > Authentication**
2. Click "Get started"
3. Click on "Email/Password" provider
4. Enable it by toggling the switch
5. Click "Save"

## Step 3: Create a Firestore Database

1. In the Firebase Console, go to **Build > Firestore Database**
2. Click "Create database"
3. Select **Start in test mode** (for development)
4. Choose a location close to you
5. Click "Create"

## Step 4: Get Your Firebase Config

1. In the Firebase Console, click the settings icon ⚙️ in the top left
2. Select "Project settings"
3. Go to the "General" tab
4. Scroll down to "Your apps" section
5. Find or create a **Web** app
6. Copy the config object (it looks like the example below)

## Step 5: Update Your Code

In `src/firebase.js`, replace the `firebaseConfig` object with your actual credentials:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

Example from Firebase Console:
```javascript
const firebaseConfig = {
  apiKey: "AIzaSyB-123456789abcdefgh",
  authDomain: "safedose-app.firebaseapp.com",
  projectId: "safedose-app",
  storageBucket: "safedose-app.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890"
};
```

## Step 6: Install Firebase

```bash
npm install firebase
```

## Step 7: Test the App

1. Run your dev server: `npm run dev`
2. Go to http://localhost:5173
3. Create an account or login
4. Your data will be stored in Firestore under your user ID

## Security Rules (Important!)

For production, update your Firestore security rules:

1. Go to **Build > Firestore Database**
2. Click on the "Rules" tab
3. Replace the rules with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
  }
}
```

This ensures each user can only access their own data.

## Troubleshooting

**Error: "firebase is not defined"**
- Run `npm install firebase` again

**Error: "Cannot read property 'uid' of null"**
- The user is not logged in. This is handled by the Auth component.

**Firestore quota exceeded**
- You're exceeding the free tier limits. Check your usage in Firebase Console.

## What's Stored in Firestore?

Each user has a document with:
- `schedules`: Array of medication schedules
- `emergencyContacts`: Array of emergency contact info
- `medicationHistory`: Array of past medication events
- `alertMethod`: Alert preferences (light, sound, vibration)
- `createdAt`: When the account was created
- `updatedAt`: Last update timestamp

## Free Tier Limits

- **Database**: 1 GB storage, 50,000 reads/day
- **Authentication**: Free for up to 10,000 sign-ups/month

This is more than enough for personal use!
