# Google Sheets Integration Setup Guide

## What Changed

Your app now uses **Google Sheets** instead of Firebase for all data storage! 

- **Authentication**: uid/password (stored in Google Sheets USERS tab)
- **Medications**: Stored in MEDICATIONS sheet
- **Emergency Contacts**: Stored in EMERGENCY_CONTACTS sheet
- **Medication History**: Stored in MEDICATION_HISTORY sheet
- **Email Notifications**: Still using EmailJS (unchanged)

---

## Setup Steps

### 1. Google Apps Script Setup ✅ (Already Done for You)

The Google Apps Script code is provided in `GOOGLE_APPS_SCRIPT.js`. Here's what to do:

1. **Open your Google Sheet** (DoseManager sheet)
2. **Go to Extensions → Apps Script**
3. **Delete all existing code** and paste from `GOOGLE_APPS_SCRIPT.js`
4. **Run the `setupSheets` function** once:
   - Click the dropdown showing function names
   - Select `setupSheets`
   - Click the Run button (play icon)
   - Authorize when prompted
5. **Deploy as Web App**:
   - Click **"New Deployment"** (top right)
   - Select **Type: Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy**
   - **Copy the Deployment URL**

### 2. Update the Endpoint URL

In [src/googleSheetsService.js](src/googleSheetsService.js), find this line:

```javascript
const GOOGLE_SHEETS_URL = 'https://script.google.com/macros/s/AKfycbxfZ-d9FEIjjNGOCEzOHH7RGPIR5balI4Gf98-i_e-MtqNXt4jjaA2dkGBqsY29cG7s/exec'
```

**Replace it with your new Deployment URL** from step 1.5.

---

## Testing

1. **Visit http://localhost:5178/**
2. **Sign Up** with a new user ID (e.g., "testuser"):
   - User ID: testuser
   - Password: password123 (6+ chars)
   - First Name, Last Name, Gender, DOB
3. **Add a Medication**:
   - Name: "Aspirin"
   - Dosage: "500mg"
   - Check "Notify if Missed"
4. **Add Emergency Contact**:
   - Name: "John Doe"
   - Email: your email address
5. **Mark as Skipped** and verify email is sent
6. **Log out and Log back in** - data should persist!

---

## Sheets Structure

### USERS Sheet
| id | pwd | fName | lName | gender | dob | deviceId |
|----|-----|-------|-------|--------|-----|----------|
| testuser | password123 | Test | User | Male | 01/01/1990 | 1 |

### MEDICATIONS Sheet
| id | uid | medication | dosage | frequency | schedule | notifyIfMissed | createdAt |
|----|-----|-----------|--------|-----------|----------|----------------|-----------|

### EMERGENCY_CONTACTS Sheet
| id | uid | name | email | createdAt |
|----|-----|------|-------|-----------|

### MEDICATION_HISTORY Sheet
| id | uid | medication | status | timestamp |
|----|-----|-----------|--------|-----------|

---

## Features

✅ **Multi-user system**: Each user has their own data  
✅ **Persistent storage**: Data saves to Google Sheets (not just browser)  
✅ **Email notifications**: Emergency contacts alerted when dose missed  
✅ **Clean login/signup**: Now uses user ID instead of email  
✅ **Medication tracking**: Add, update, delete medications  
✅ **History tracking**: See all doses taken/skipped  

---

## Troubleshooting

**Data not showing after login?**
- Check browser console (F12) for API errors
- Verify your Deployment URL is correct in `googleSheetsService.js`
- Make sure you ran the `setupSheets()` function in Apps Script

**Emails not sending?**
- Check that EmailJS is configured with your Service ID, Template ID, and Public Key
- Verify emergency contact email addresses are valid

**Login fails?**
- Make sure you signed up first with a username/password
- Check that the user ID matches exactly (case-sensitive)

---

## Next Steps

Optional features to add later:
- 🌙 Dark mode toggle
- 📊 Adherence charts
- 📱 Push notifications  
- 🔔 Auto reminders at medication times
- 📄 Export PDF reports

---

**Your app is now fully functional with Google Sheets!** 🎉
