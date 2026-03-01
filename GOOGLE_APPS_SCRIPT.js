// ===== GOOGLE APPS SCRIPT FOR DOSE MANAGER =====
// Deploy as: New Deployment > Web App > Execute as Me > Anyone
// Copy the endpoint URL after deployment

// Sheet names
const USERS_SHEET = 'USERS'
const MEDICATIONS_SHEET = 'MEDICATIONS'
const EMERGENCY_CONTACTS_SHEET = 'EMERGENCY_CONTACTS'
const MEDICATION_HISTORY_SHEET = 'MEDICATION_HISTORY'

// Get the spreadsheet
function getSpreadsheet() {
  return SpreadsheetApp.getActiveSpreadsheet()
}

// ===== MAIN HANDLER =====
function doGet(e) {
  return ContentService.createTextOutput('DoseManager API - Use POST requests')
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents)
    const action = data.action

    // Authentication
    if (action === 'login') {
      return handleLogin(data)
    } else if (action === 'signup') {
      return handleSignup(data)
    }
    
    // Medications
    else if (action === 'addMedication') {
      return handleAddMedication(data)
    } else if (action === 'getMedications') {
      return handleGetMedications(data)
    } else if (action === 'updateMedication') {
      return handleUpdateMedication(data)
    } else if (action === 'deleteMedication') {
      return handleDeleteMedication(data)
    }
    
    // Emergency Contacts
    else if (action === 'addContact') {
      return handleAddContact(data)
    } else if (action === 'getContacts') {
      return handleGetContacts(data)
    } else if (action === 'updateContact') {
      return handleUpdateContact(data)
    } else if (action === 'deleteContact') {
      return handleDeleteContact(data)
    }
    
    // Medication History
    else if (action === 'addHistory') {
      return handleAddHistory(data)
    } else if (action === 'getHistory') {
      return handleGetHistory(data)
    }
    
    else {
      return jsonResponse({ success: false, message: 'Invalid action' })
    }
  } catch (error) {
    return jsonResponse({ success: false, error: error.toString() })
  }
}

// ===== AUTHENTICATION =====
function handleLogin(data) {
  const { uid, pwd } = data
  const sheet = getSpreadsheet().getSheetByName(USERS_SHEET)
  const values = sheet.getDataRange().getValues()
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] == uid && values[i][1] == pwd) {
      return jsonResponse({
        success: true,
        user: {
          uid: values[i][0],
          fName: values[i][2],
          lName: values[i][3],
          gender: values[i][4],
          dob: values[i][5],
          deviceId: values[i][6]
        }
      })
    }
  }
  
  return jsonResponse({ success: false, message: 'Invalid credentials' })
}

function handleSignup(data) {
  const { uid, pwd, fName, lName, gender, dob, deviceId } = data
  const sheet = getSpreadsheet().getSheetByName(USERS_SHEET)
  const values = sheet.getDataRange().getValues()
  
  // Check if user exists
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] == uid) {
      return jsonResponse({ success: false, message: 'User already exists' })
    }
  }
  
  // Add new user
  sheet.appendRow([uid, pwd, fName, lName, gender, dob, deviceId])
  
  return jsonResponse({
    success: true,
    message: 'Signup successful',
    user: { uid, fName, lName, gender, dob, deviceId }
  })
}

// ===== MEDICATIONS =====
function handleAddMedication(data) {
  const { uid, medication, dosage, frequency, schedule, notifyIfMissed } = data
  const sheet = getSpreadsheet().getSheetByName(MEDICATIONS_SHEET)
  const id = Utilities.getUuid()
  
  sheet.appendRow([id, uid, medication, dosage, frequency, schedule || '', notifyIfMissed ? 'Yes' : 'No', new Date()])
  
  return jsonResponse({ success: true, message: 'Medication added', id })
}

function handleGetMedications(data) {
  const { uid } = data
  const sheet = getSpreadsheet().getSheetByName(MEDICATIONS_SHEET)
  const values = sheet.getDataRange().getValues()
  const medications = []
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][1] == uid) {
      medications.push({
        id: values[i][0],
        medication: values[i][2],
        dosage: values[i][3],
        frequency: values[i][4],
        schedule: values[i][5],
        notifyIfMissed: values[i][6] === 'Yes'
      })
    }
  }
  
  return jsonResponse({ success: true, medications })
}

function handleUpdateMedication(data) {
  const { id, medication, dosage, frequency, schedule, notifyIfMissed } = data
  const sheet = getSpreadsheet().getSheetByName(MEDICATIONS_SHEET)
  const values = sheet.getDataRange().getValues()
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] == id) {
      sheet.getRange(i + 1, 3, 1, 5).setValues([[medication, dosage, frequency, schedule || '', notifyIfMissed ? 'Yes' : 'No']])
      return jsonResponse({ success: true, message: 'Medication updated' })
    }
  }
  
  return jsonResponse({ success: false, message: 'Medication not found' })
}

function handleDeleteMedication(data) {
  const { id } = data
  const sheet = getSpreadsheet().getSheetByName(MEDICATIONS_SHEET)
  const values = sheet.getDataRange().getValues()
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] == id) {
      sheet.deleteRow(i + 1)
      return jsonResponse({ success: true, message: 'Medication deleted' })
    }
  }
  
  return jsonResponse({ success: false, message: 'Medication not found' })
}

// ===== EMERGENCY CONTACTS =====
function handleAddContact(data) {
  const { uid, name, email } = data
  const sheet = getSpreadsheet().getSheetByName(EMERGENCY_CONTACTS_SHEET)
  const id = Utilities.getUuid()
  
  sheet.appendRow([id, uid, name, email, new Date()])
  
  return jsonResponse({ success: true, message: 'Contact added', id })
}

function handleGetContacts(data) {
  const { uid } = data
  const sheet = getSpreadsheet().getSheetByName(EMERGENCY_CONTACTS_SHEET)
  const values = sheet.getDataRange().getValues()
  const contacts = []
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][1] == uid) {
      contacts.push({
        id: values[i][0],
        name: values[i][2],
        email: values[i][3]
      })
    }
  }
  
  return jsonResponse({ success: true, contacts })
}

function handleUpdateContact(data) {
  const { id, name, email } = data
  const sheet = getSpreadsheet().getSheetByName(EMERGENCY_CONTACTS_SHEET)
  const values = sheet.getDataRange().getValues()
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] == id) {
      sheet.getRange(i + 1, 3, 1, 2).setValues([[name, email]])
      return jsonResponse({ success: true, message: 'Contact updated' })
    }
  }
  
  return jsonResponse({ success: false, message: 'Contact not found' })
}

function handleDeleteContact(data) {
  const { id } = data
  const sheet = getSpreadsheet().getSheetByName(EMERGENCY_CONTACTS_SHEET)
  const values = sheet.getDataRange().getValues()
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] == id) {
      sheet.deleteRow(i + 1)
      return jsonResponse({ success: true, message: 'Contact deleted' })
    }
  }
  
  return jsonResponse({ success: false, message: 'Contact not found' })
}

// ===== MEDICATION HISTORY =====
function handleAddHistory(data) {
  const { uid, medication, status, timestamp } = data
  const sheet = getSpreadsheet().getSheetByName(MEDICATION_HISTORY_SHEET)
  const id = Utilities.getUuid()
  
  sheet.appendRow([id, uid, medication, status, timestamp || new Date()])
  
  return jsonResponse({ success: true, message: 'History recorded', id })
}

function handleGetHistory(data) {
  const { uid } = data
  const sheet = getSpreadsheet().getSheetByName(MEDICATION_HISTORY_SHEET)
  const values = sheet.getDataRange().getValues()
  const history = []
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][1] == uid) {
      history.push({
        id: values[i][0],
        medication: values[i][2],
        status: values[i][3],
        timestamp: values[i][4]
      })
    }
  }
  
  return jsonResponse({ success: true, history })
}

// ===== UTILITY =====
function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON)
}

// ===== SHEET SETUP (Run this once to create sheet structure) =====
function setupSheets() {
  const ss = getSpreadsheet()
  
  // Create MEDICATIONS sheet
  if (!ss.getSheetByName(MEDICATIONS_SHEET)) {
    const sheet = ss.insertSheet(MEDICATIONS_SHEET)
    sheet.appendRow(['id', 'uid', 'medication', 'dosage', 'frequency', 'schedule', 'notifyIfMissed', 'createdAt'])
  }
  
  // Create EMERGENCY_CONTACTS sheet
  if (!ss.getSheetByName(EMERGENCY_CONTACTS_SHEET)) {
    const sheet = ss.insertSheet(EMERGENCY_CONTACTS_SHEET)
    sheet.appendRow(['id', 'uid', 'name', 'email', 'createdAt'])
  }
  
  // Create MEDICATION_HISTORY sheet
  if (!ss.getSheetByName(MEDICATION_HISTORY_SHEET)) {
    const sheet = ss.insertSheet(MEDICATION_HISTORY_SHEET)
    sheet.appendRow(['id', 'uid', 'medication', 'status', 'timestamp'])
  }
  
  Logger.log('Sheets setup complete!')
}
