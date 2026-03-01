import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp
} from 'firebase/firestore'
import { db } from './firebase'

// Get user data from Firestore
export const getUserData = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId)
    const userSnap = await getDoc(userRef)
    
    if (userSnap.exists()) {
      return userSnap.data()
    }
    return null
  } catch (error) {
    console.error('Error getting user data:', error)
    throw error
  }
}

// Initialize user data in Firestore
export const initializeUserData = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId)
    const userData = {
      schedules: [
        { id: 1, time: '08:00', medication: 'Blood Pressure Medicine', taken: false, skipped: false },
        { id: 2, time: '14:00', medication: 'Vitamin D', taken: false, skipped: false },
        { id: 3, time: '20:00', medication: 'Sleep Aid', taken: false, skipped: false }
      ],
      emergencyContacts: [
        { id: 1, name: 'Jane Doe', phone: '555-0123', notifyIfMissed: true }
      ],
      medicationHistory: [],
      alertMethod: {
        light: true,
        sound: true,
        vibration: true
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }
    
    await setDoc(userRef, userData)
    return userData
  } catch (error) {
    console.error('Error initializing user data:', error)
    throw error
  }
}

// Update schedules
export const updateSchedules = async (userId, schedules) => {
  try {
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      schedules: schedules,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    console.error('Error updating schedules:', error)
    throw error
  }
}

// Update emergency contacts
export const updateEmergencyContacts = async (userId, contacts) => {
  try {
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      emergencyContacts: contacts,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    console.error('Error updating emergency contacts:', error)
    throw error
  }
}

// Update medication history
export const updateMedicationHistory = async (userId, history) => {
  try {
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      medicationHistory: history,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    console.error('Error updating medication history:', error)
    throw error
  }
}

// Update alert methods
export const updateAlertMethod = async (userId, alertMethod) => {
  try {
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      alertMethod: alertMethod,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    console.error('Error updating alert method:', error)
    throw error
  }
}

// Update streaks and badges
export const updateStreaksAndBadges = async (userId, streakData, badges) => {
  try {
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      streak: streakData,
      badges: badges,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    console.error('Error updating streaks:', error)
    throw error
  }
}

// Update only badges
export const updateBadges = async (userId, badges) => {
  try {
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      badges: badges,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    console.error('Error updating badges:', error)
    throw error
  }
}

// Update family sharing
export const updateFamilyMembers = async (userId, familyMembers) => {
  try {
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      familyMembers: familyMembers,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    console.error('Error updating family members:', error)
    throw error
  }
}

// Update recurring medications
export const updateRecurringMedications = async (userId, recurringMedications) => {
  try {
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      recurringMedications: recurringMedications,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    console.error('Error updating recurring medications:', error)
    throw error
  }
}

// Update user settings
export const updateSettings = async (userId, settings) => {
  try {
    const userRef = doc(db, 'users', userId)
    await updateDoc(userRef, {
      settings: settings,
      updatedAt: serverTimestamp()
    })
  } catch (error) {
    console.error('Error updating settings:', error)
    throw error
  }
}
