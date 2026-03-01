// Google Sheets API Service
const GOOGLE_SHEETS_URL = 'https://script.google.com/macros/s/AKfycbxfZ-d9FEIjjNGOCEzOHH7RGPIR5balI4Gf98-i_e-MtqNXt4jjaA2dkGBqsY29cG7s/exec'

// Helper function to make API calls
const callGoogleSheetsAPI = async (action, data) => {
  try {
    const response = await fetch(GOOGLE_SHEETS_URL, {
      method: 'POST',
      body: JSON.stringify({ action, ...data })
    })
    const result = await response.json()
    return result
  } catch (error) {
    console.error(`API Error (${action}):`, error)
    throw error
  }
}

// ===== AUTHENTICATION =====
export const loginUser = async (uid, pwd) => {
  return callGoogleSheetsAPI('login', { uid, pwd })
}

export const signupUser = async (uid, pwd, fName, lName, gender, dob, deviceId = 1) => {
  return callGoogleSheetsAPI('signup', { uid, pwd, fName, lName, gender, dob, deviceId })
}

// ===== MEDICATIONS =====
export const addMedication = async (uid, medication, dosage, frequency, schedule, notifyIfMissed) => {
  return callGoogleSheetsAPI('addMedication', {
    uid,
    medication,
    dosage,
    frequency,
    schedule,
    notifyIfMissed
  })
}

export const getMedications = async (uid) => {
  return callGoogleSheetsAPI('getMedications', { uid })
}

export const updateMedication = async (id, medication, dosage, frequency, schedule, notifyIfMissed) => {
  return callGoogleSheetsAPI('updateMedication', {
    id,
    medication,
    dosage,
    frequency,
    schedule,
    notifyIfMissed
  })
}

export const deleteMedication = async (id) => {
  return callGoogleSheetsAPI('deleteMedication', { id })
}

// ===== EMERGENCY CONTACTS =====
export const addContact = async (uid, name, email) => {
  return callGoogleSheetsAPI('addContact', { uid, name, email })
}

export const getContacts = async (uid) => {
  return callGoogleSheetsAPI('getContacts', { uid })
}

export const updateContact = async (id, name, email) => {
  return callGoogleSheetsAPI('updateContact', { id, name, email })
}

export const deleteContact = async (id) => {
  return callGoogleSheetsAPI('deleteContact', { id })
}

// ===== MEDICATION HISTORY =====
export const addMedicationHistory = async (uid, medication, status, timestamp) => {
  return callGoogleSheetsAPI('addHistory', { uid, medication, status, timestamp: timestamp || new Date().toLocaleString() })
}

export const getMedicationHistory = async (uid) => {
  return callGoogleSheetsAPI('getHistory', { uid })
}
