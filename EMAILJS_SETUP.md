# Setting Up Email Notifications for SafeDose

## Step 1: Create a Free EmailJS Account
1. Go to https://www.emailjs.com/
2. Sign up with your email (free tier is perfect for this)
3. Go to Dashboard → Account → Copy your **Public Key**

## Step 2: Configure Your Email Service
1. In EmailJS Dashboard, go to **Email Services**
2. Click **"Add Service"** → Choose **Gmail** (or your email provider)
3. Connect your email and authorize it
4. Copy the **Service ID** (looks like `service_xxxxx`)

## Step 3: Create Email Template
1. Go to **Email Templates**
2. Click **"Create New Template"**
3. Name it: `template_missed_dose`
4. Use this template:

```
Subject: ⚠️ Medication Reminder - {{medication_name}} Missed

Hello {{to_name}},

{{user_name}} has missed their scheduled dose of {{medication_name}}.

Missed at: {{missed_time}}

Please follow up with them to ensure they take their medication.

View SafeDose: {{contact_url}}

Best regards,
SafeDose Medication Reminder System
```

5. Copy your **Template ID** (looks like `template_xxxxx`)

## Step 4: Update SafeDose
1. Open `src/emailService.js`
2. Replace these lines:
   - Line 6: `'service_safedose'` → your Service ID
   - Line 7: `'template_missed_dose'` → your Template ID
   - Line 9: `'EMAILJS_PUBLIC_KEY'` → your Public Key

## Step 5: Update Emergency Contacts
Add your emergency contact with their **EMAIL ADDRESS** (not phone number):
- Name: Jane Doe
- Email: jane@example.com (this is where alerts will be sent)
- Notify if Missed: ✓ Checked

That's it! When someone misses a dose, their emergency contacts will get an email automatically.

**Note:** The free EmailJS tier allows 200 emails/month, which is plenty for medication reminders.
