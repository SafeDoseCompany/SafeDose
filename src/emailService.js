import emailjs from '@emailjs/browser'

// Initialize EmailJS - get your public key from https://dashboard.emailjs.com/admin/account
// For now, this uses a placeholder - you'll need to set up a free EmailJS account
const PUBLIC_KEY = 'EzBlyvi3-yl6tRIEh' // Replace with your public key

// Initialize EmailJS (do this once when app loads)
export const initEmailJS = () => {
  try {
    emailjs.init(PUBLIC_KEY)
  } catch (error) {
    console.warn('EmailJS not initialized - emails will not be sent:', error)
  }
}

// Send missed dose alert email to emergency contact
export const sendMissedDoseEmail = async (contactEmail, contactName, medicationName, userName) => {
  if (PUBLIC_KEY === 'EMAILJS_PUBLIC_KEY') {
    console.warn('EmailJS not configured - skipping email')
    return false
  }

  try {
    const templateParams = {
      to_email: contactEmail,
      to_name: contactName,
      user_name: userName,
      medication_name: medicationName,
      missed_time: new Date().toLocaleString(),
      contact_url: window.location.href
    }

    const response = await emailjs.send(
      'service_l8ztyma', // Service ID (you'll create this in EmailJS)
      'template_vugo2cg', // Template ID (you'll create this in EmailJS)
      templateParams
    )

    console.log('Email sent successfully:', response)
    return true
  } catch (error) {
    console.error('Failed to send email:', error)
    return false
  }
}

// Send bulk emails to multiple contacts
export const sendMissedDoseEmailBulk = async (contacts, medicationName, userName) => {
  const results = []

  for (const contact of contacts) {
    if (contact.notifyIfMissed) {
      try {
        const sent = await sendMissedDoseEmail(
          contact.phone, // Note: This should ideally be an email, not phone
          contact.name,
          medicationName,
          userName
        )
        results.push({ contact: contact.name, sent })
      } catch (error) {
        console.error(`Failed to notify ${contact.name}:`, error)
        results.push({ contact: contact.name, sent: false })
      }
    }
  }

  return results
}
