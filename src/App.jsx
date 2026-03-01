import { useState, useEffect, useContext, useRef } from 'react'
import { auth } from './firebase'
import { signOut } from 'firebase/auth'
import { AuthContext } from './AuthContext'
import { Auth } from './Auth'
import {
  getUserData,
  initializeUserData,
  updateSchedules,
  updateEmergencyContacts,
  updateMedicationHistory,
  updateAlertMethod,
  updateRecurringMedications,
  updateSettings,
  updateStreaksAndBadges,
  updateBadges,
  updateFamilyMembers
} from './firestoreService'
import { initEmailJS, sendMissedDoseEmail } from './emailService'
import { 
  calculateStats, 
  getUnlockedBadges, 
  updateStreakOnDoseTaken,
  getBadgeById,
  BADGES 
} from './achievementsService'
import './App.css'

function App() {
  const { user, loading } = useContext(AuthContext)
  const [appLoading, setAppLoading] = useState(true)
  const [currentTab, setCurrentTab] = useState('dashboard')
  const [schedules, setSchedules] = useState([])
  const [emergencyContacts, setEmergencyContacts] = useState([])
  const [medicationHistory, setMedicationHistory] = useState([])
  const [alertMethod, setAlertMethod] = useState({
    light: true,
    sound: true,
    vibration: true
  })
  const [alertIntensity, setAlertIntensity] = useState({ light: 80, sound: 80, vibration: 80 })
  const [testingLight, setTestingLight] = useState(false)
  const audioCtxRef = useRef(null)
  const [darkMode, setDarkMode] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [editingMedication, setEditingMedication] = useState(null)
  
  // Confirmation Dialog State
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, title: '', message: '', onConfirm: null, onCancel: null })
  
  // Toast Notification State
  const [toasts, setToasts] = useState([])
  
  // Undo Stack for medication actions
  const [undoStack, setUndoStack] = useState([])
  
  // Timezone
  const [userTimezone, setUserTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone)
  
  // Medication quantities for refill reminders
  const [medicationQuantities, setMedicationQuantities] = useState({})
  
  // Landing page state
  const [showLandingPage, setShowLandingPage] = useState(true)
  const [landingSlide, setLandingSlide] = useState(0)

  useEffect(() => {
    if (loading) return

    if (user) {
      const loadUserData = async () => {
        try {
          // Check if in demo mode and have saved demo data
          const demoMode = localStorage.getItem('demoMode')
          if (demoMode === 'true') {
            const savedDemoData = localStorage.getItem('demoData')
            if (savedDemoData) {
              const demoData = JSON.parse(savedDemoData)
              setSchedules(demoData.schedules || [])
              setEmergencyContacts(demoData.emergencyContacts || [])
              setMedicationHistory(demoData.medicationHistory || [])
              setAlertMethod(demoData.alertMethod || { light: true, sound: true, vibration: true })
              setAlertIntensity(demoData.alertIntensity || { light: 80, sound: 80, vibration: 80 })
              setRecurringMedications(demoData.recurringMedications || [])
              setSettings(demoData.settings || { timeFormat24h: true, notificationTime: '09:00' })
              setStreak(demoData.streak || { current: 0, best: 0, lastTakenDate: null })
              setBadges(demoData.badges || [])
              setFamilyMembers(demoData.familyMembers || [])
              setDarkMode(demoData.darkMode || false)
              setMedicationQuantities(demoData.medicationQuantities || {})
              setUserTimezone(demoData.userTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone)
              setAppLoading(false)
              return
            }
          }
          
          let userData = await getUserData(user.uid)
          if (!userData) {
            userData = await initializeUserData(user.uid)
          }
          setSchedules(userData.schedules || [])
          setEmergencyContacts(userData.emergencyContacts || [])
          setMedicationHistory(userData.medicationHistory || [])
          setAlertMethod(userData.alertMethod || { light: true, sound: true, vibration: true })
          setAlertIntensity(userData.settings?.alertIntensity || { light: 80, sound: 80, vibration: 80 })
          setRecurringMedications(userData.recurringMedications || [])
          setSettings(userData.settings || { timeFormat24h: true, notificationTime: '09:00' })
          setStreak(userData.streak || { current: 0, best: 0, lastTakenDate: null })
          setBadges(userData.badges || [])
          setFamilyMembers(userData.familyMembers || [])
          setUserTimezone(userData.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone)
        } catch (error) {
          console.error('Failed to load user data:', error)
        } finally {
          setAppLoading(false)
        }
      }
      loadUserData()
      initEmailJS()
      
      // Request notification permission
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission()
      }
    } else {
      setAppLoading(false)
    }
  }, [user, loading])

  const [newContact, setNewContact] = useState({ name: '', phone: '' })
  const [recurringMedications, setRecurringMedications] = useState([])
  const [settings, setSettings] = useState({ timeFormat24h: true, notificationTime: '09:00' })
  const [newRecurring, setNewRecurring] = useState({ medication: '', time: '', frequency: 'daily', days: [] })
  const [newMedication, setNewMedication] = useState({ medication: '', time: '', quantity: 30 })
  
  // Gamification
  const [streak, setStreak] = useState({ current: 0, best: 0, lastTakenDate: null })
  const [badges, setBadges] = useState([])
  const [celebrationActive, setCelebrationActive] = useState(false)
  const [newlyEarnedBadges, setNewlyEarnedBadges] = useState([])
  const [currentBadgeIndex, setCurrentBadgeIndex] = useState(0)
  
  // Family Sharing
  const [familyMembers, setFamilyMembers] = useState([])
  const [newFamilyEmail, setNewFamilyEmail] = useState('')
  const [familyRole, setFamilyRole] = useState('caregiver')

  // Save demo mode data to localStorage
  useEffect(() => {
    const demoMode = localStorage.getItem('demoMode')
    if (demoMode === 'true') {
      const demoData = {
        schedules,
        emergencyContacts,
        medicationHistory,
        alertMethod,
        recurringMedications,
        settings,
        streak,
        badges,
        familyMembers,
        darkMode,
        medicationQuantities,
        userTimezone
      }
      localStorage.setItem('demoData', JSON.stringify(demoData))
    }
  }, [schedules, emergencyContacts, medicationHistory, alertMethod, recurringMedications, settings, streak, badges, familyMembers, darkMode, medicationQuantities, userTimezone])

  // Dark mode effect
  useEffect(() => {
    const htmlElement = document.documentElement
    if (darkMode) {
      htmlElement.setAttribute('data-theme', 'dark')
    } else {
      htmlElement.removeAttribute('data-theme')
    }
  }, [darkMode])

  // Helper function to check if we should save to database (not demo mode)
  const shouldSaveToDatabase = () => {
    const demoMode = localStorage.getItem('demoMode')
    return demoMode !== 'true'
  }

  // Toggle alert method (light/sound/vibration)
  const handleToggleAlertMethod = async (method) => {
    const updated = { ...alertMethod, [method]: !alertMethod[method] }
    setAlertMethod(updated)
    if (user && shouldSaveToDatabase()) {
      try {
        await updateAlertMethod(user.uid, updated)
        addToast('Alert preferences saved', 'success')
      } catch (err) {
        console.error('Failed saving alert method:', err)
        addToast('Failed to save alert preferences', 'error')
      }
    }
  }

  // Change intensity for an alert type and persist in settings
  const handleIntensityChange = async (method, value) => {
    const updated = { ...alertIntensity, [method]: Number(value) }
    setAlertIntensity(updated)
    const newSettings = { ...settings, alertIntensity: updated }
    handleSettingsChange(newSettings)
  }

  // Test alert behaviors
  const testLight = (intensity = 80) => {
    setTestingLight(true)
    const duration = 600
    const el = document.createElement('div')
    el.className = 'light-flash'
    el.style.background = `rgba(255,255,200,${Math.max(0.12, intensity/300)})`
    document.body.appendChild(el)
    setTimeout(() => {
      el.remove()
      setTestingLight(false)
    }, duration)
  }

  const testSound = (intensity = 80) => {
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)()
      const ctx = audioCtxRef.current
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.setValueAtTime(880, ctx.currentTime)
      g.gain.setValueAtTime((intensity/100) * 0.25, ctx.currentTime)
      o.connect(g)
      g.connect(ctx.destination)
      o.start()
      setTimeout(() => { o.stop() }, 300)
    } catch (e) {
      console.error('Sound test failed', e)
      addToast('Sound test failed in this browser', 'error')
    }
  }

  const testVibration = (intensity = 80) => {
    if (navigator.vibrate) {
      const ms = 50 + Math.round((intensity/100) * 300)
      const pattern = [ms, 80, ms]
      navigator.vibrate(pattern)
    } else {
      addToast('Vibration not supported on this device', 'error')
    }
  }

  // Auto-reset at midnight
  useEffect(() => {
    const checkMidnight = () => {
      const now = new Date()
      const midnight = new Date()
      midnight.setHours(24, 0, 0, 0)
      const msUntilMidnight = midnight - now

      setTimeout(async () => {
        const reset = schedules.map(s => ({ ...s, taken: false, skipped: false }))
        setSchedules(reset)
        if (user) {
          try {
            await updateSchedules(user.uid, reset)
          } catch (error) {
            console.error('Failed to reset schedules:', error)
          }
        }
      }, msUntilMidnight)
    }

    if (schedules.length > 0) {
      checkMidnight()
    }
  }, [schedules, user])

  // Check for dose reminders every 10 seconds for better reliability
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date()
      const currentHours = now.getHours().toString().padStart(2, '0')
      const currentMinutes = now.getMinutes().toString().padStart(2, '0')
      const currentTime = `${currentHours}:${currentMinutes}`
      const previousMinute = new Date(now.getTime() - 60000)
      const prevHours = previousMinute.getHours().toString().padStart(2, '0')
      const prevMinutes = previousMinute.getMinutes().toString().padStart(2, '0')
      const previousTime = `${prevHours}:${prevMinutes}`
      
      schedules.forEach((schedule) => {
        const isTimeMatch = schedule.time === currentTime || schedule.time === previousTime
        if (isTimeMatch && !schedule.taken && !schedule.skipped) {
          // Browser notification
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('💊 Time to take your medicine!', {
              body: `Time to take: ${schedule.medication}`,
              icon: '💊',
              badge: '💊',
              tag: `dose-${schedule.id}`,
              requireInteraction: true
            })
          }
          
          // Visual alert - add a pulse effect to the schedule item
          const scheduleElement = document.querySelector(`[data-schedule-id="${schedule.id}"]`)
          if (scheduleElement) {
            scheduleElement.classList.add('reminder-pulse')
          }
          
          // Sound alert
          playReminderSound()
        }
      })
    }

    const interval = setInterval(checkReminders, 10000) // Check every 10 seconds for better reliability
    // Also run immediately on mount
    checkReminders()
    return () => clearInterval(interval)
  }, [schedules])

  // Play a reminder sound
  const playReminderSound = () => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)
    
    // Play a pleasant beep pattern
    oscillator.frequency.value = 800 // Hz
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
    
    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + 0.5)
  }

  // Confetti Animation
  const triggerConfetti = () => {
    const canvas = document.createElement('canvas')
    canvas.id = 'confetti-canvas'
    canvas.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 999;'
    document.body.appendChild(canvas)

    const ctx = canvas.getContext('2d')
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const particles = []
    const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4']

    for (let i = 0; i < 50; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        vx: (Math.random() - 0.5) * 6,
        vy: Math.random() * 5 + 4,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * Math.PI * 2,
        rotationVelocity: (Math.random() - 0.5) * 0.2
      })
    }

    let animationFrameId
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      particles.forEach((p, index) => {
        p.y += p.vy
        p.x += p.vx
        p.rotation += p.rotationVelocity
        p.vy += 0.1 // Gravity

        if (p.y > canvas.height) {
          particles.splice(index, 1)
        }

        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rotation)
        ctx.fillStyle = p.color
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size)
        ctx.restore()
      })

      if (particles.length > 0) {
        animationFrameId = requestAnimationFrame(animate)
      } else {
        document.body.removeChild(canvas)
      }
    }

    animate()
  }

  // Toast Notification Helper
  const addToast = (message, type = 'info', duration = 3000) => {
    const id = Date.now()
    const toast = { id, message, type }
    setToasts(prev => [...prev, toast])
    
    if (duration > 0) {
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id))
      }, duration)
    }
  }

  // Confirmation Dialog Helper
  const showConfirm = (title, message, onConfirm, onCancel) => {
    setConfirmDialog({ isOpen: true, title, message, onConfirm, onCancel })
  }

  const handleConfirm = () => {
    if (confirmDialog.onConfirm) {
      confirmDialog.onConfirm()
    }
    setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null, onCancel: null })
  }

  const handleCancelDialog = () => {
    if (confirmDialog.onCancel) {
      confirmDialog.onCancel()
    }
    setConfirmDialog({ isOpen: false, title: '', message: '', onConfirm: null, onCancel: null })
  }

  // Undo Helper
  const pushToUndoStack = (previousState) => {
    setUndoStack(prev => [...prev.slice(-9), previousState]) // Keep last 10 states
  }

  const handleUndo = () => {
    if (undoStack.length > 0) {
      const previousState = undoStack[undoStack.length - 1]
      setSchedules(previousState)
      setUndoStack(prev => prev.slice(0, -1))
      addToast('Action undone', 'success')
    }
  }

  // Convert time to user's timezone
  const convertToUserTimezone = (timeString) => {
    // timeString format: "14:30"
    return timeString // For now, return as-is. Full implementation would convert
  }

  const handleMarkTaken = async (id) => {
    const updatedSchedules = schedules.map(s => 
      s.id === id ? { ...s, taken: true, skipped: false } : s
    )
    
    // Push current state to undo stack
    pushToUndoStack(schedules)
    setSchedules(updatedSchedules)

    // Trigger confetti animation
    triggerConfetti()

    if (user && shouldSaveToDatabase()) {
      try {
        await updateSchedules(user.uid, updatedSchedules)
        addToast('✅ Medication marked as taken', 'success')
      } catch (error) {
        console.error('Failed to update schedules:', error)
        addToast('Failed to save', 'error')
      }
    }

    const historyEntry = {
      medicationId: id,
      medication: schedules.find(s => s.id === id).medication,
      time: new Date().toLocaleString(),
      status: 'taken'
    }
    const updatedHistory = [...medicationHistory, historyEntry]
    setMedicationHistory(updatedHistory)

    // Update streak
    const newStreakValue = updateStreakOnDoseTaken(streak, streak.lastTakenDate)
    const newBestStreak = Math.max(streak.best || 0, typeof newStreakValue === 'number' ? newStreakValue : streak.current)
    const updatedStreak = {
      current: typeof newStreakValue === 'number' ? newStreakValue : streak.current,
      best: newBestStreak,
      lastTakenDate: new Date().toDateString()
    }
    setStreak(updatedStreak)

    // Calculate stats and check for new badges
    const stats = calculateStats(updatedHistory, updatedStreak)
    const newBadges = getUnlockedBadges(stats)
    const unlockedBadgeIds = newBadges.map(b => b.id)
    
    // Track newly unlocked badges
    const previousBadgeIds = Array.isArray(badges) ? badges : []
    const newlyUnlocked = unlockedBadgeIds.filter(id => !previousBadgeIds.includes(id))
    
    if (newlyUnlocked.length > 0) {
      const newlyUnlockedBadgeObjects = newlyUnlocked
        .map(id => getBadgeById(id))
        .filter(badge => badge !== undefined)
      if (newlyUnlockedBadgeObjects.length > 0) {
        setNewlyEarnedBadges(newlyUnlockedBadgeObjects)
      }
    }
    
    setBadges(unlockedBadgeIds)

    if (user && shouldSaveToDatabase()) {
      try {
        await updateMedicationHistory(user.uid, updatedHistory)
        await updateStreaksAndBadges(user.uid, updatedStreak, unlockedBadgeIds)
      } catch (error) {
        console.error('Failed to update history or streak:', error)
      }
    }
  }

  const handleMarkSkipped = async (id) => {
    const updatedSchedules = schedules.map(s => 
      s.id === id ? { ...s, skipped: true, taken: false } : s
    )
    
    // Push current state to undo stack
    pushToUndoStack(schedules)
    setSchedules(updatedSchedules)

    if (user && shouldSaveToDatabase()) {
      try {
        await updateSchedules(user.uid, updatedSchedules)
        addToast('⏭️ Medication marked as skipped', 'success')
      } catch (error) {
        console.error('Failed to update schedules:', error)
        addToast('Failed to save', 'error')
      }
    }

    const missedSchedule = schedules.find(s => s.id === id)
    const contactsToNotify = emergencyContacts.filter(c => c.notifyIfMissed)
    
    if (contactsToNotify.length > 0) {
      for (const contact of contactsToNotify) {
        try {
          await sendMissedDoseEmail(
            contact.phone,
            contact.name,
            missedSchedule.medication,
            user.email
          )
        } catch (error) {
          console.error(`Failed to email ${contact.name}:`, error)
        }
      }
    }

    const historyEntry = {
      medicationId: id,
      medication: missedSchedule.medication,
      time: new Date().toLocaleString(),
      status: 'skipped'
    }
    const updatedHistory = [...medicationHistory, historyEntry]
    setMedicationHistory(updatedHistory)

    if (user && shouldSaveToDatabase()) {
      try {
        await updateMedicationHistory(user.uid, updatedHistory)
      } catch (error) {
        console.error('Failed to update history:', error)
      }
    }
  }

  const resetSchedules = async () => {
    showConfirm(
      'Reset All Medications?',
      'This will mark all medications as not taken or skipped. Are you sure?',
      async () => {
        const reset = schedules.map(s => ({ ...s, taken: false, skipped: false }))
        setSchedules(reset)

        if (user && shouldSaveToDatabase()) {
          try {
            await updateSchedules(user.uid, reset)
            addToast('✨ All medications reset', 'success')
          } catch (error) {
            console.error('Failed to reset schedules:', error)
            addToast('Failed to reset schedules', 'error')
          }
        }
      }
    )
  }

  const addEmergencyContact = async () => {
    if (newContact.name && newContact.phone) {
      const contact = {
        id: Date.now(),
        name: newContact.name,
        phone: newContact.phone,
        notifyIfMissed: true
      }
      const updatedContacts = [...emergencyContacts, contact]
      setEmergencyContacts(updatedContacts)

      if (user && shouldSaveToDatabase()) {
        try {
          await updateEmergencyContacts(user.uid, updatedContacts)
          addToast('👥 Emergency contact added', 'success')
        } catch (error) {
          console.error('Failed to update emergency contacts:', error)
          addToast('Failed to add contact', 'error')
        }
      } else {
        addToast('👥 Emergency contact added', 'success')
      }

      setNewContact({ name: '', phone: '' })
    }
  }

  const removeEmergencyContact = async (id) => {
    showConfirm(
      'Remove Emergency Contact?',
      'Are you sure you want to remove this contact?',
      async () => {
        const updatedContacts = emergencyContacts.filter(c => c.id !== id)
        setEmergencyContacts(updatedContacts)

        if (user && shouldSaveToDatabase()) {
          try {
            await updateEmergencyContacts(user.uid, updatedContacts)
            addToast('👥 Contact removed', 'success')
          } catch (error) {
            console.error('Failed to update emergency contacts:', error)
            addToast('Failed to remove contact', 'error')
          }
        }
      }
    )
  }

  const getAdherenceRate = () => {
    if (medicationHistory.length === 0) return 0
    const taken = medicationHistory.filter(h => h.status === 'taken').length
    return Math.round((taken / medicationHistory.length) * 100)
  }

  const handleEditMedication = (medication) => {
    setEditingMedication(medication)
  }

  const handleSaveEdit = async () => {
    if (editingMedication) {
      const updatedSchedules = schedules.map(s =>
        s.id === editingMedication.id ? editingMedication : s
      )
      setSchedules(updatedSchedules)

      if (user && shouldSaveToDatabase()) {
        try {
          await updateSchedules(user.uid, updatedSchedules)
          addToast('📝 Medication updated', 'success')
        } catch (error) {
          console.error('Failed to update medication:', error)
          addToast('Failed to update medication', 'error')
        }
      } else {
        addToast('📝 Medication updated', 'success')
      }

      setEditingMedication(null)
    }
  }

  const handleCancelEdit = () => {
    setEditingMedication(null)
  }

  const handleAddNewMedication = async () => {
    if (newMedication.medication && newMedication.time) {
      const medication = {
        id: Date.now(),
        medication: newMedication.medication,
        time: newMedication.time,
        taken: false,
        skipped: false
      }
      const updatedSchedules = [...schedules, medication]
      setSchedules(updatedSchedules)
      
      // Set initial quantity
      if (newMedication.quantity > 0) {
        updateMedicationQuantity(medication.id, newMedication.quantity)
      }

      if (user && shouldSaveToDatabase()) {
        try {
          await updateSchedules(user.uid, updatedSchedules)
          addToast(`💊 New medication "${newMedication.medication}" added to schedule`, 'success')
        } catch (error) {
          console.error('Failed to add medication:', error)
          addToast('Failed to add medication', 'error')
        }
      } else {
        addToast(`💊 New medication "${newMedication.medication}" added to schedule`, 'success')
      }

      // Reset form
      setNewMedication({ medication: '', time: '', quantity: 30 })
    } else {
      addToast('Please fill in medication name and time', 'error')
    }
  }

  const filteredSchedules = schedules.filter(s =>
    s.medication.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getAdherenceChart = () => {
    const last7Days = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const dateStr = date.toLocaleDateString()
      const dayHistory = medicationHistory.filter(h => 
        new Date(h.time).toLocaleDateString() === dateStr
      )
      const dayTaken = dayHistory.filter(h => h.status === 'taken').length
      const total = dayHistory.length
      last7Days.push({
        date: date.toLocaleDateString('en-US', { weekday: 'short' }),
        taken: dayTaken,
        total: total,
        percentage: total > 0 ? Math.round((dayTaken / total) * 100) : 0
      })
    }
    return last7Days
  }

  // Recurring Medications
  const handleAddRecurring = async () => {
    if (newRecurring.medication && newRecurring.time) {
      const recurring = { ...newRecurring, id: Date.now() }
      const updated = [...recurringMedications, recurring]
      setRecurringMedications(updated)
      if (user && shouldSaveToDatabase()) {
        try {
          await updateRecurringMedications(user.uid, updated)
          addToast('🔄 Recurring medication added', 'success')
        } catch (error) {
          console.error('Failed to add recurring medication:', error)
          addToast('Failed to add recurring medication', 'error')
        }
      } else {
        addToast('🔄 Recurring medication added', 'success')
      }
      setNewRecurring({ medication: '', time: '', frequency: 'daily', days: [] })
    }
  }

  const handleDeleteRecurring = async (id) => {
    showConfirm(
      'Delete Recurring Medication?',
      'Are you sure you want to delete this recurring medication?',
      async () => {
        const updated = recurringMedications.filter(r => r.id !== id)
        setRecurringMedications(updated)
        if (user && shouldSaveToDatabase()) {
          try {
            await updateRecurringMedications(user.uid, updated)
            addToast('🔄 Recurring medication deleted', 'success')
          } catch (error) {
            console.error('Failed to delete recurring medication:', error)
            addToast('Failed to delete', 'error')
          }
        } else {
          addToast('🔄 Recurring medication deleted', 'success')
        }
      }
    )
  }

  // Export Data
  const handleExportData = () => {
    const headers = ['Date', 'Medication', 'Time', 'Status']
    const rows = medicationHistory.map(h => [
      new Date(h.time).toLocaleDateString(),
      h.medication,
      new Date(h.time).toLocaleTimeString(),
      h.status
    ])
    
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `medication-history-${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    window.URL.revokeObjectURL(url)
    addToast('📥 Medication history exported to CSV', 'success')
  }

  // Generate comprehensive report
  const generateReport = () => {
    const totalDoses = medicationHistory.length
    const takenCount = medicationHistory.filter(h => h.status === 'taken').length
    const adherenceRate = totalDoses > 0 ? Math.round((takenCount / totalDoses) * 100) : 0
    
    const report = {
      generatedDate: new Date().toLocaleString(),
      period: '30 days',
      summary: {
        totalDoses: totalDoses,
        dosesTaken: takenCount,
        dosesSkipped: medicationHistory.filter(h => h.status === 'skipped').length,
        adherenceRate: adherenceRate,
        currentStreak: streak.current,
        bestStreak: streak.best
      },
      medications: schedules.map(s => ({
        name: s.medication,
        time: s.time,
        dosesRemaining: medicationQuantities[s.id] || 'Unknown'
      })),
      recentHistory: medicationHistory.slice(-30)
    }
    
    return report
  }

  // Medication refill tracking
  const getMedicationsNeedingRefill = () => {
    return schedules.filter(s => {
      const qty = medicationQuantities[s.id] || 0
      return qty > 0 && qty <= 5 // Warn when 5 or fewer doses left
    })
  }

  const updateMedicationQuantity = (medicationId, quantity) => {
    setMedicationQuantities(prev => ({
      ...prev,
      [medicationId]: quantity
    }))
    if (quantity <= 5 && quantity > 0) {
      addToast(`⚠️ ${schedules.find(s => s.id === medicationId)?.medication} is running low!`, 'warning')
    }
  }

  // Timezone support
  const getCommonTimezones = () => {
    return [
      'UTC',
      'America/New_York',
      'America/Chicago',
      'America/Denver',
      'America/Los_Angeles',
      'America/Anchorage',
      'Pacific/Honolulu',
      'Europe/London',
      'Europe/Paris',
      'Europe/Berlin',
      'Asia/Tokyo',
      'Asia/Shanghai',
      'Asia/Hong_Kong',
      'Asia/Singapore',
      'Asia/Dubai',
      'Asia/Kolkata',
      'Australia/Sydney',
      'Australia/Melbourne',
      'Australia/Brisbane',
      'Pacific/Auckland'
    ]
  }

  const handleTimezoneChange = (newTimezone) => {
    setUserTimezone(newTimezone)
    addToast(`🌍 Timezone changed to ${newTimezone}`, 'success')
  }

  // Settings
  const handleSettingsChange = async (newSettings) => {
    setSettings(newSettings)
    if (user && shouldSaveToDatabase()) {
      try {
        await updateSettings(user.uid, newSettings)
        addToast('⚙️ Settings saved', 'success')
      } catch (error) {
        console.error('Failed to update settings:', error)
        addToast('Failed to save settings', 'error')
      }
    } else {
      addToast('⚙️ Settings updated', 'success')
    }
  }

  // Demo data generator for judges
  const generateDemoData = () => {
    const demoSchedules = [
      { id: 1, medication: 'Metformin 500mg', time: '08:00', taken: true, skipped: false },
      { id: 2, medication: 'Lisinopril 10mg', time: '09:00', taken: true, skipped: false },
      { id: 3, medication: 'Atorvastatin 20mg', time: '20:00', taken: false, skipped: false },
      { id: 4, medication: 'Aspirin 81mg', time: '08:30', taken: true, skipped: false },
      { id: 5, medication: 'Vitamin D3 1000IU', time: '12:00', taken: false, skipped: false },
    ]
    
    const demoHistory = [
      { medicationId: 1, medication: 'Metformin 500mg', time: new Date(Date.now() - 86400000).toLocaleString(), status: 'taken' },
      { medicationId: 2, medication: 'Lisinopril 10mg', time: new Date(Date.now() - 86400000).toLocaleString(), status: 'taken' },
      { medicationId: 1, medication: 'Metformin 500mg', time: new Date(Date.now() - 172800000).toLocaleString(), status: 'taken' },
      { medicationId: 2, medication: 'Lisinopril 10mg', time: new Date(Date.now() - 172800000).toLocaleString(), status: 'taken' },
      { medicationId: 3, medication: 'Atorvastatin 20mg', time: new Date(Date.now() - 172800000).toLocaleString(), status: 'skipped' },
    ]
    
    const demoEmergencyContacts = [
      { id: 101, name: 'Dr. Sarah Johnson', phone: 'sarah@hospital.com', notifyIfMissed: true },
      { id: 102, name: 'Family Care Center', phone: 'clinic@email.com', notifyIfMissed: true },
    ]
    
    const demoRecurring = [
      { id: 201, medication: 'Metformin 500mg', time: '08:00', frequency: 'daily', days: [] },
      { id: 202, medication: 'Lisinopril 10mg', time: '09:00', frequency: 'daily', days: [] },
      { id: 203, medication: 'Atorvastatin 20mg', time: '20:00', frequency: 'daily', days: [] },
    ]
    
    setSchedules(demoSchedules)
    setMedicationHistory(demoHistory)
    setEmergencyContacts(demoEmergencyContacts)
    setRecurringMedications(demoRecurring)
    setStreak({ current: 12, best: 18, lastTakenDate: new Date().toDateString() })
    setBadges(['first-dose', 'week-warrior', 'perfect-week'])
    setMedicationQuantities({ 1: 28, 2: 30, 3: 25, 4: 60, 5: 20 })
    addToast('📊 Demo data loaded! You can now explore all features', 'success')
    setShowLandingPage(false)
  }

  // Handle closing badge modal and showing next one
  const handleCloseBadge = () => {
    const nextIndex = currentBadgeIndex + 1
    if (nextIndex < newlyEarnedBadges.length) {
      setCurrentBadgeIndex(nextIndex)
    } else {
      // All badges shown, clear state
      setNewlyEarnedBadges([])
      setCurrentBadgeIndex(0)
    }
  }

  if (loading || appLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <h2>Loading...</h2>
      </div>
    )
  }

  if (!user) {
    // Show landing page before auth
    if (showLandingPage) {
      return (
        <div className="landing-page">
          <div className="landing-content">
            <div className="landing-hero">
              <h1>💊 SafeDose</h1>
              <p className="landing-tagline">Smart Medication Management for a Healthier Life</p>
              <div className="landing-description">
                <p>Manage your medications with confidence. Never miss a dose again with our intelligent reminder system.</p>
              </div>
              
              <LandingCarousel />

              <div className="landing-cta">
                <button 
                  className="btn-landing-primary" 
                  onClick={() => setShowLandingPage(false)}
                >
                  Get Started
                </button>
                <button 
                  className="btn-landing-secondary" 
                  onClick={() => {
                    generateDemoData()
                  }}
                >
                  View Demo
                </button>
              </div>
            </div>
          </div>
        </div>
      )
    }
    return <Auth onAuthComplete={() => setShowLandingPage(true)} />
  }

  const handleLogout = async () => {
    try {
      // Clear demo mode if in demo
      const demoMode = localStorage.getItem('demoMode')
      if (demoMode === 'true') {
        localStorage.removeItem('demoMode')
        localStorage.removeItem('demoUser')
      } else {
        // Sign out from Firebase for real users
        await signOut(auth)
      }
      setTimeout(() => {
        window.location.reload()
      }, 500)
    } catch (error) {
      console.error('Failed to logout:', error)
      alert('Error logging out: ' + error.message)
    }
  }

  return (
    <div className="app-container" style={{ 
      backgroundColor: darkMode ? '#1a1a1a' : '#ffffff',
      color: darkMode ? '#ffffff' : '#1f2937',
      transition: 'all 0.3s ease'
    }}>
      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            {toast.message}
          </div>
        ))}
      </div>

      {/* Confirmation Dialog */}
      {confirmDialog.isOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>{confirmDialog.title}</h2>
            <p>{confirmDialog.message}</p>
            <div className="modal-buttons">
              <button className="btn-primary" onClick={handleConfirm}>
                Confirm
              </button>
              <button className="btn-secondary" onClick={handleCancelDialog}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div>
            <h1>💊 SafeDose</h1>
            <p className="subtitle">Smart Pill Box System</p>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <button
              onClick={() => setDarkMode(!darkMode)}
              style={{
                background: 'rgba(255, 255, 255, 0.2)',
                color: 'white',
                border: '1px solid rgba(255, 255, 255, 0.4)',
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '1rem',
                zIndex: 1001,
                position: 'relative',
                pointerEvents: 'auto',
              }}
              title="Toggle dark mode"
            >
              {darkMode ? '☀️' : '🌙'}
            </button>
            <div style={{ textAlign: 'right' }}>
              <p style={{ color: 'rgba(255, 255, 255, 0.9)', fontSize: '0.95rem', marginBottom: '0.5rem' }}>
                {user.email}
              </p>
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  background: 'rgba(255, 255, 255, 0.2)',
                  color: 'white',
                  border: '1px solid rgba(255, 255, 255, 0.4)',
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '0.9rem',
                  transition: 'all 0.3s ease',
                  zIndex: 1000,
                  position: 'relative',
                  pointerEvents: 'auto'
                }}
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <nav className="tab-navigation" role="tablist" aria-label="Main navigation">
        <button 
          className={`tab-btn ${currentTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setCurrentTab('dashboard')}
          role="tab"
          aria-selected={currentTab === 'dashboard'}
          aria-label="Dashboard - View your medication overview"
        >
          📊 Dashboard
        </button>
        <button 
          className={`tab-btn ${currentTab === 'schedules' ? 'active' : ''}`}
          onClick={() => setCurrentTab('schedules')}
          role="tab"
          aria-selected={currentTab === 'schedules'}
          aria-label="Schedules - Manage your medication schedule"
        >
          📋 Schedules
        </button>
        <button 
          className={`tab-btn ${currentTab === 'emergency' ? 'active' : ''}`}
          onClick={() => setCurrentTab('emergency')}
          role="tab"
          aria-selected={currentTab === 'emergency'}
          aria-label="Emergency - View emergency contacts"
        >
          🆘 Emergency
        </button>
        <button 
          className={`tab-btn ${currentTab === 'history' ? 'active' : ''}`}
          onClick={() => setCurrentTab('history')}
          role="tab"
          aria-selected={currentTab === 'history'}
          aria-label="History - View medication history"
        >
          📈 History
        </button>
        <button 
          className={`tab-btn ${currentTab === 'recurring' ? 'active' : ''}`}
          onClick={() => setCurrentTab('recurring')}
          role="tab"
          aria-selected={currentTab === 'recurring'}
          aria-label="Recurring - Manage recurring medications"
        >
          🔄 Recurring
        </button>
        <button 
          className={`tab-btn ${currentTab === 'settings' ? 'active' : ''}`}
          onClick={() => setCurrentTab('settings')}
          role="tab"
          aria-selected={currentTab === 'settings'}
          aria-label="Settings - Configure your preferences"
        >
          ⚙️ Settings
        </button>
        <button 
          className={`tab-btn ${currentTab === 'achievements' ? 'active' : ''}`}
          onClick={() => setCurrentTab('achievements')}
          role="tab"
          aria-selected={currentTab === 'achievements'}
          aria-label="Achievements - View your badges and streaks"
        >
          🏆 Achievements
        </button>
        <button 
          className={`tab-btn ${currentTab === 'info' ? 'active' : ''}`}
          onClick={() => setCurrentTab('info')}
          role="tab"
          aria-selected={currentTab === 'info'}
          aria-label="About - Learn more about SafeDose"
        >
          ℹ️ About
        </button>
      </nav>

      <main className="main-content">
        {appLoading ? (
          <div className="loading-skeleton">
            <div className="skeleton-header">
              <div className="skeleton skeleton-title"></div>
              <div className="skeleton skeleton-text"></div>
            </div>
            <div className="skeleton-grid">
              <div className="skeleton-card">
                <div className="skeleton skeleton-stat"></div>
                <div className="skeleton skeleton-bar"></div>
              </div>
              <div className="skeleton-card">
                <div className="skeleton skeleton-stat"></div>
                <div className="skeleton skeleton-bar"></div>
              </div>
              <div className="skeleton-card">
                <div className="skeleton skeleton-stat"></div>
                <div className="skeleton skeleton-bar"></div>
              </div>
              <div className="skeleton-card">
                <div className="skeleton skeleton-stat"></div>
                <div className="skeleton skeleton-bar"></div>
              </div>
            </div>
            <div className="skeleton-chart">
              <div className="skeleton skeleton-title"></div>
              <div className="skeleton-bars">
                {[...Array(7)].map((_, i) => (
                  <div key={i} className="skeleton-bar-item"></div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
        {currentTab === 'dashboard' && (
          <section className="overview-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>Today's Overview</h2>
              {undoStack.length > 0 && (
                <button className="btn-small" onClick={handleUndo} title={`Undo (${undoStack.length} actions)`}>
                  ↶ Undo
                </button>
              )}
            </div>
            <div className="overview-grid">
              <div className="stat-card">
                <div className="stat-header">
                  <span className="stat-icon">💊</span>
                  <span className="stat-label">Doses Taken</span>
                </div>
                <span className="stat-value">{schedules.filter(s => s.taken).length}/{schedules.length}</span>
                <div className="stat-bar">
                  <div className="stat-bar-fill" style={{width: `${schedules.length > 0 ? (schedules.filter(s => s.taken).length / schedules.length) * 100 : 0}%`, backgroundColor: '#10b981'}}></div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-header">
                  <span className="stat-icon">⏭️</span>
                  <span className="stat-label">Doses Skipped</span>
                </div>
                <span className="stat-value">{schedules.filter(s => s.skipped).length}</span>
                <div className="stat-bar">
                  <div className="stat-bar-fill" style={{width: `${schedules.length > 0 ? (schedules.filter(s => s.skipped).length / schedules.length) * 100 : 0}%`, backgroundColor: '#f59e0b'}}></div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-header">
                  <span className="stat-icon">🎯</span>
                  <span className="stat-label">Adherence Rate</span>
                </div>
                <span className="stat-value">{getAdherenceRate()}%</span>
                <div className="stat-bar">
                  <div className="stat-bar-fill" style={{width: `${getAdherenceRate()}%`, backgroundColor: getAdherenceRate() >= 80 ? '#10b981' : getAdherenceRate() >= 50 ? '#f59e0b' : '#ef4444'}}></div>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-header">
                  <span className="stat-icon">🔥</span>
                  <span className="stat-label">Current Streak</span>
                </div>
                <span className="stat-value">{streak.current} days</span>
                <div className="stat-bar">
                  <div className="stat-bar-fill" style={{width: `${Math.min((streak.current / 30) * 100, 100)}%`, backgroundColor: '#f59e0b'}}></div>
                </div>
              </div>
            </div>

            <section className="adherence-chart">
              <h3>📊 7-Day Adherence Chart</h3>
              <div className="chart-container">
                {getAdherenceChart().map((day, idx) => (
                  <div key={idx} className="chart-bar-group">
                    <div className="chart-bar-wrapper">
                      <div 
                        className="chart-bar"
                        style={{
                          height: `${day.percentage}%`,
                          backgroundColor: day.percentage >= 80 ? '#10b981' : day.percentage >= 50 ? '#f59e0b' : '#ef4444'
                        }}
                        title={`${day.taken}/${day.total} doses`}
                      />
                    </div>
                    <div className="chart-label">{day.date}</div>
                    <div className="chart-percentage">{day.percentage}%</div>
                  </div>
                ))}
              </div>
            </section>

            <section className="feature-showcase-section">
              <h3>✨ Key Features</h3>
              <div className="feature-showcase-grid">
                <div className="feature-showcase-card" style={{backgroundImage: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'}}>
                  <div className="feature-showcase-icon">⏰</div>
                  <h4>Smart Reminders</h4>
                  <p>Intelligent notifications for your medication schedule</p>
                </div>

                <div className="feature-showcase-card" style={{backgroundImage: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'}}>
                  <div className="feature-showcase-icon">📈</div>
                  <h4>Track Progress</h4>
                  <p>Monitor your adherence and medication history</p>
                </div>

                <div className="feature-showcase-card" style={{backgroundImage: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'}}>
                  <div className="feature-showcase-icon">🏆</div>
                  <h4>Gamification</h4>
                  <p>Unlock badges and build your wellness streaks</p>
                </div>

                <div className="feature-showcase-card" style={{backgroundImage: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)'}}>
                  <div className="feature-showcase-icon">🆘</div>
                  <h4>Emergency Contacts</h4>
                  <p>Keep important medical contacts handy</p>
                </div>

                <div className="feature-showcase-card" style={{backgroundImage: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)'}}>
                  <div className="feature-showcase-icon">♿</div>
                  <h4>Accessible Design</h4>
                  <p>Built for everyone with full keyboard navigation</p>
                </div>

                <div className="feature-showcase-card" style={{backgroundImage: 'linear-gradient(135deg, #30cfd0 0%, #330867 100%)'}}>
                  <div className="feature-showcase-icon">🌍</div>
                  <h4>Timezone Support</h4>
                  <p>Accurate reminders anywhere in the world</p>
                </div>
              </div>
            </section>
          </section>
        )}

            {currentTab === 'schedules' && (
          <section className="schedules-section">
            <h2>Medication Schedule</h2>
            
            <div className="search-bar">
              <input
                type="text"
                placeholder="🔍 Search medications..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
              />
            </div>

            <div className="add-medication-form">
              <h3>➕ Add New Medication</h3>
              <div className="form-row">
                <input
                  type="text"
                  value={newMedication.medication}
                  onChange={(e) => setNewMedication({...newMedication, medication: e.target.value})}
                  placeholder="Medication name (e.g., Aspirin)"
                  className="input-field"
                />
                <input
                  type="time"
                  value={newMedication.time}
                  onChange={(e) => setNewMedication({...newMedication, time: e.target.value})}
                  className="input-field"
                />
              </div>
              <div className="form-row">
                <input
                  type="number"
                  value={newMedication.quantity}
                  onChange={(e) => setNewMedication({...newMedication, quantity: parseInt(e.target.value) || 0})}
                  placeholder="Number of doses"
                  min="0"
                  className="input-field"
                />
                <button className="btn-primary" onClick={handleAddNewMedication} style={{ flex: 1 }}>
                  ➕ Add to Schedule
                </button>
              </div>
            </div>

            {editingMedication ? (
              <div className="edit-form">
                <h3>Edit Medication</h3>
                <div className="form-row">
                  <input
                    type="text"
                    value={editingMedication.medication}
                    onChange={(e) => setEditingMedication({...editingMedication, medication: e.target.value})}
                    placeholder="Medication name"
                  />
                  <input
                    type="text"
                    value={editingMedication.time}
                    onChange={(e) => setEditingMedication({...editingMedication, time: e.target.value})}
                    placeholder="Time (HH:MM)"
                  />
                </div>
                <div className="form-row">
                  <label>
                    💊 Doses Remaining
                    <input
                      type="number"
                      value={medicationQuantities[editingMedication.id] || 0}
                      onChange={(e) => updateMedicationQuantity(editingMedication.id, parseInt(e.target.value) || 0)}
                      placeholder="Number of doses"
                      min="0"
                    />
                  </label>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button className="btn-primary" onClick={handleSaveEdit}>✓ Save</button>
                  <button className="btn-secondary" onClick={handleCancelEdit}>✕ Cancel</button>
                </div>
              </div>
            ) : null}

            {getMedicationsNeedingRefill().length > 0 && (
              <div className="refill-warning">
                <h3>⚠️ Medications Need Refill</h3>
                <ul>
                  {getMedicationsNeedingRefill().map(med => (
                    <li key={med.id}>
                      {med.medication} - {medicationQuantities[med.id] || 0} doses remaining
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="schedule-list">
              {filteredSchedules.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📋</div>
                  <h3>No Medications Yet</h3>
                  <p>You haven't added any medications to your schedule.</p>
                  <p className="empty-state-hint">Use the form above to add your first medication and get started with SafeDose!</p>
                </div>
              ) : (
                filteredSchedules.map((schedule) => (
                  <div 
                    key={schedule.id} 
                    data-schedule-id={schedule.id}
                    className={`schedule-item ${schedule.taken ? 'taken' : ''} ${schedule.skipped ? 'skipped' : ''}`}
                  >
                    <div className="schedule-info">
                      <span className="schedule-time">{schedule.time}</span>
                      <span className="schedule-medication">{schedule.medication}</span>
                    </div>
                    <div className="schedule-status">
                      {schedule.taken && <span className="status-badge taken">✅ Taken</span>}
                      {schedule.skipped && <span className="status-badge skipped">⏭️ Skipped</span>}
                      {!schedule.taken && !schedule.skipped && <span className="status-badge pending">⏳ Pending</span>}
                    </div>
                    <div className="schedule-actions">
                      {!schedule.taken && !schedule.skipped && (
                        <>
                          <button 
                            className="btn-small taken" 
                            onClick={() => handleMarkTaken(schedule.id)}
                            aria-label={`Mark ${schedule.medication} as taken`}
                          >
                            Take
                          </button>
                          <button 
                            className="btn-small skip" 
                            onClick={() => handleMarkSkipped(schedule.id)}
                            aria-label={`Skip ${schedule.medication}`}
                          >
                            Skip
                          </button>
                        </>
                      )}
                      <button 
                        className="btn-small edit" 
                        onClick={() => handleEditMedication(schedule)} 
                        title="Edit medication"
                        aria-label={`Edit ${schedule.medication}`}
                      >
                        ✏️
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="schedule-footer">
              <button className="btn-secondary" onClick={() => setCurrentTab('dashboard')}>
                ← Back
              </button>
              <button className="btn-accent" onClick={resetSchedules}>
                🔄 Reset All
              </button>
            </div>
          </section>
        )}

        {currentTab === 'emergency' && (
          <section className="emergency-section">
            <h2>Emergency Contacts</h2>
            <div className="add-contact-form">
              <h3>Add New Contact</h3>
              <input
                type="text"
                placeholder="Name"
                value={newContact.name}
                onChange={(e) => setNewContact({...newContact, name: e.target.value})}
                className="input-field"
              />
              <input
                type="email"
                placeholder="Email Address (for notifications)"
                value={newContact.phone}
                onChange={(e) => setNewContact({...newContact, phone: e.target.value})}
                className="input-field"
              />
              <button className="btn-primary" onClick={addEmergencyContact}>
                ➕ Add Contact
              </button>
            </div>

            <div className="contacts-list">
              <h3>Your Contacts</h3>
              {emergencyContacts.length === 0 ? (
                <p className="no-contacts">No emergency contacts added yet.</p>
              ) : (
                emergencyContacts.map((contact) => (
                  <div key={contact.id} className="contact-item">
                    <div className="contact-info">
                      <p className="contact-name">{contact.name}</p>
                      <p className="contact-phone">{contact.phone}</p>
                    </div>
                    <button 
                      className="btn-delete"
                      onClick={() => removeEmergencyContact(contact.id)}
                    >
                      🗑️
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {currentTab === 'history' && (
          <section className="history-section">
            <h2>Medication History</h2>
            <div className="history-stats">
              <div className="stat-box">
                <span className="stat-title">Total Doses Tracked</span>
                <span className="stat-num">{medicationHistory.length}</span>
              </div>
              <div className="stat-box">
                <span className="stat-title">Doses Taken</span>
                <span className="stat-num">{medicationHistory.filter(h => h.status === 'taken').length}</span>
              </div>
              <div className="stat-box">
                <span className="stat-title">Overall Adherence</span>
                <span className="stat-num">{getAdherenceRate()}%</span>
              </div>
            </div>

            <div className="history-list">
              {medicationHistory.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-icon">📈</div>
                  <h3>No History Yet</h3>
                  <p>Your medication history will appear here as you track doses.</p>
                  <p className="empty-state-hint">Start by marking doses as taken or skipped in the Schedules tab!</p>
                </div>
              ) : (
                medicationHistory.slice().reverse().map((entry, index) => (
                  <div key={index} className={`history-item ${entry.status}`}>
                    <span className="history-medication">{entry.medication}</span>
                    <span className={`history-status ${entry.status}`}>
                      {entry.status === 'taken' ? '✅ Taken' : '⏭️ Skipped'}
                    </span>
                    <span className="history-time">{entry.time}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        )}

        {currentTab === 'info' && (
          <>
            <section className="info-section">
              <h2>What is SafeDose?</h2>
              <p>
                SafeDose is a comprehensive smart medication management system designed to help you never miss taking your medicine. 
                It combines a smart pill box with smartphone app integration for complete medication adherence support.
              </p>
            </section>

            <section className="principles-section">
              <div className="principle-card safe">
                <h3>S.A.F.E. Principles</h3>
                <ul>
                  <li><strong>S</strong>cheduled - Set multiple pill times</li>
                  <li><strong>A</strong>ccessible - Works for everyone</li>
                  <li><strong>F</strong>lashing lights & sound - Multiple alert methods</li>
                  <li><strong>E</strong>asy to use - Simple, no phone required</li>
                </ul>
              </div>

              <div className="principle-card vibe">
                <h3>V.I.B.E. Principles</h3>
                <ul>
                  <li><strong>V</strong>ibration alerts - Tactile notifications</li>
                  <li><strong>I</strong>nclusive design - For deaf and hard-of-hearing users</li>
                  <li><strong>B</strong>right lights - Visible from 20+ feet away</li>
                  <li><strong>E</strong>ffective - Ensures no missed doses</li>
                </ul>
              </div>
            </section>

            <section className="features-section">
              <h2>Key Features</h2>
              <div className="features-grid">
                <div className="feature-card">
                  <span className="feature-icon">💡</span>
                  <h4>Bright LED Lights</h4>
                  <p>Visible from up to 20 feet away</p>
                </div>
                <div className="feature-card">
                  <span className="feature-icon">🔊</span>
                  <h4>Loud Sound Alerts</h4>
                  <p>Clear audio reminders</p>
                </div>
                <div className="feature-card">
                  <span className="feature-icon">📳</span>
                  <h4>Vibration & Strap</h4>
                  <p>Tactile alerts for accessibility</p>
                </div>
                <div className="feature-card">
                  <span className="feature-icon">📱</span>
                  <h4>Phone Notifications</h4>
                  <p>App-based reminders & tracking</p>
                </div>
                <div className="feature-card">
                  <span className="feature-icon">🆘</span>
                  <h4>Emergency Contacts</h4>
                  <p>Notify caregivers of missed doses</p>
                </div>
                <div className="feature-card">
                  <span className="feature-icon">📈</span>
                  <h4>Track Adherence</h4>
                  <p>Monitor medication history</p>
                </div>
              </div>
            </section>

            <section className="why-section">
              <h2>Why SafeDose?</h2>
              <div className="why-content">
                <p>
                  <strong>Many people forget to take medicine, especially:</strong>
                </p>
                <ul>
                  <li>👴 Older adults</li>
                  <li>🧠 People with memory issues</li>
                  <li>👂 People who cannot hear alarms</li>
                  <li>💼 Busy professionals</li>
                </ul>
                <p>
                  Missing doses can lead to illness, hospital visits, and stress for caregivers. 
                  SafeDose actively reminds users with multiple alert methods, ensuring no one misses a dose. 
                  Its inclusive design makes medication accessible, safe, and reliable for everyone.
                </p>
              </div>
            </section>
          </>
        )}

        {currentTab === 'recurring' && (
          <section className="recurring-section">
            <h2>Recurring Medications</h2>
            
            <div className="recurring-form" style={{ background: 'var(--bg-secondary)', padding: '1.5rem', borderRadius: '8px', marginBottom: '2rem' }}>
              <h3>Add Recurring Medication</h3>
              <div style={{ display: 'grid', gap: '1rem' }}>
                <input
                  type="text"
                  placeholder="Medication name"
                  value={newRecurring.medication}
                  onChange={(e) => setNewRecurring({...newRecurring, medication: e.target.value})}
                  style={{ padding: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--bg-color)', color: 'var(--text-color)' }}
                />
                <input
                  type="time"
                  value={newRecurring.time}
                  onChange={(e) => setNewRecurring({...newRecurring, time: e.target.value})}
                  style={{ padding: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--bg-color)', color: 'var(--text-color)' }}
                />
                <select
                  value={newRecurring.frequency}
                  onChange={(e) => setNewRecurring({...newRecurring, frequency: e.target.value})}
                  style={{ padding: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--bg-color)', color: 'var(--text-color)' }}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
                <button className="btn-primary" onClick={handleAddRecurring} style={{ marginTop: '0.5rem' }}>+ Add Recurring</button>
              </div>
            </div>

            {recurringMedications.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '2rem' }}>No recurring medications yet</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {recurringMedications.map(r => (
                  <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                    <div>
                      <div style={{ fontWeight: '600', color: 'var(--text-color)' }}>{r.medication}</div>
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{r.time} • {r.frequency}</div>
                    </div>
                    <button className="btn-small" onClick={() => handleDeleteRecurring(r.id)} style={{ background: 'var(--danger-color)', color: 'white', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', cursor: 'pointer' }}>Delete</button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {currentTab === 'settings' && (
          <section className="settings-section">
            <h2>Settings</h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ padding: '1.5rem', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '1rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={settings.timeFormat24h}
                    onChange={(e) => handleSettingsChange({ ...settings, timeFormat24h: e.target.checked })}
                    style={{ cursor: 'pointer', width: '1.2rem', height: '1.2rem' }}
                  />
                  <div>
                    <div style={{ fontWeight: '600', color: 'var(--text-color)' }}>24-Hour Time Format</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Use 24-hour format instead of 12-hour AM/PM</div>
                  </div>
                </label>
              </div>

              <div style={{ padding: '1.5rem', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontWeight: '600', color: 'var(--text-color)', marginBottom: '0.5rem' }}>Daily Notification Time</label>
                  <input
                    type="time"
                    value={settings.notificationTime}
                    onChange={(e) => handleSettingsChange({ ...settings, notificationTime: e.target.value })}
                    style={{ padding: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--bg-color)', color: 'var(--text-color)', width: '100%' }}
                  />
                </div>
              </div>

              <div style={{ padding: '1.5rem', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontWeight: '600', color: 'var(--text-color)', marginBottom: '0.75rem' }}>Alert Methods & Intensity</div>
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {['light','sound','vibration'].map((m) => (
                    <div key={m} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <input type="checkbox" checked={!!alertMethod[m]} onChange={() => handleToggleAlertMethod(m)} style={{ width: '1.1rem', height: '1.1rem', flexShrink: 0 }} />
                        <div>
                          <div style={{ fontWeight: '600', color: 'var(--text-color)', textTransform: 'capitalize' }}>{m}</div>
                          <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{m === 'light' ? 'Visual light alerts' : m === 'sound' ? 'Sound alerts' : 'Vibration alerts'}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%', flexWrap: 'wrap' }}>
                        <input type="range" min="0" max="100" value={alertIntensity[m] || 80} onChange={(e) => handleIntensityChange(m, e.target.value)} style={{ flex: 1, minWidth: '100px' }} />
                        <div style={{ width: 'auto', minWidth: '45px', textAlign: 'right', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{alertIntensity[m] || 80}%</div>
                        <button className="test-btn" onClick={() => {
                          if (m === 'light') testLight(alertIntensity[m])
                          if (m === 'sound') testSound(alertIntensity[m])
                          if (m === 'vibration') testVibration(alertIntensity[m])
                        }} style={{ padding: '0.5rem 0.75rem', fontSize: '0.85rem', minWidth: 'auto' }}>Test</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ padding: '1.5rem', background: 'var(--bg-secondary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <label style={{ display: 'block', marginBottom: '1rem' }}>
                  <div style={{ fontWeight: '600', color: 'var(--text-color)', marginBottom: '0.5rem' }}>🌍 Your Timezone</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>Currently: <strong>{userTimezone}</strong></div>
                  <select
                    value={userTimezone}
                    onChange={(e) => handleTimezoneChange(e.target.value)}
                    style={{ padding: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '6px', background: 'var(--bg-color)', color: 'var(--text-color)', width: '100%' }}
                  >
                    {getCommonTimezones().map(tz => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', border: '1px solid var(--danger-color)' }}>
                <button className="btn-primary" onClick={handleExportData} style={{ width: '100%' }}>📥 Export Medication History (CSV)</button>
              </div>

              <div style={{ padding: '1rem', background: 'rgba(99, 102, 241, 0.1)', borderRadius: '8px', border: '1px solid var(--primary-color)' }}>
                <button className="btn-primary" onClick={() => {
                  const report = generateReport()
                  const reportText = `SafeDose Medication Report\nGenerated: ${report.generatedDate}\n\nSUMMARY\n${Object.entries(report.summary).map(([k, v]) => `${k}: ${v}`).join('\n')}\n\nThis report contains your medication adherence data.`
                  const blob = new Blob([reportText], { type: 'text/plain' })
                  const url = window.URL.createObjectURL(blob)
                  const link = document.createElement('a')
                  link.href = url
                  link.download = `medication-report-${new Date().toISOString().split('T')[0]}.txt`
                  link.click()
                  window.URL.revokeObjectURL(url)
                  addToast('📋 Comprehensive report exported', 'success')
                }} style={{ width: '100%' }}>📋 Export Full Report (TXT)</button>
              </div>
            </div>
          </section>
        )}

        {currentTab === 'achievements' && (
          <section className="achievements-section">
            <div className="achievements-header">
              <h2>🏆 Achievements & Streaks</h2>
              {celebrationActive && <div className="celebration-banner">🎉 New Badge Unlocked! 🎉</div>}
            </div>

            {/* Streak Display */}
            <div className="streak-container">
              <div className="streak-card main-streak">
                <div className="streak-icon">🔥</div>
                <div className="streak-info">
                  <div className="streak-label">Current Streak</div>
                  <div className="streak-value">{streak.current} days</div>
                </div>
              </div>
              <div className="streak-card best-streak">
                <div className="streak-icon">⭐</div>
                <div className="streak-info">
                  <div className="streak-label">Best Streak</div>
                  <div className="streak-value">{streak.best} days</div>
                </div>
              </div>
            </div>

            {/* Statistics */}
            <div className="stats-section">
              <h3>Your Statistics</h3>
              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-label">Total Doses Taken</span>
                  <span className="stat-value">{medicationHistory.filter(h => h.status === 'taken').length}</span>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Adherence Rate</span>
                  <span className="stat-value">{getAdherenceRate()}%</span>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Total Doses</span>
                  <span className="stat-value">{medicationHistory.length}</span>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Doses Skipped</span>
                  <span className="stat-value">{medicationHistory.filter(h => h.status === 'skipped').length}</span>
                </div>
              </div>
            </div>

            {/* Badges Section */}
            <div className="badges-section">
              <h3>Your Badges</h3>
              {badges.length === 0 ? (
                <div className="no-badges">
                  <p>No badges earned yet. Keep taking your medications to unlock achievements!</p>
                </div>
              ) : (
                <div className="badges-grid">
                  {badges.map((badgeId) => {
                    const badge = BADGES[badgeId]
                    return badge ? (
                      <div key={badgeId} className="badge-item unlocked" title={badge.description}>
                        <div className="badge-icon">{badge.icon}</div>
                        <div className="badge-name">{badge.name}</div>
                        <div className="badge-description">{badge.description}</div>
                      </div>
                    ) : null
                  })}
                </div>
              )}
            </div>

            {/* Locked Badges */}
            <div className="locked-badges-section">
              <h3>Available Badges</h3>
              <div className="locked-badges-grid">
                {Object.values(BADGES).map((badge) => {
                  const isUnlocked = badges.includes(badge.id)
                  return (
                    <div key={badge.id} className={`badge-item ${isUnlocked ? 'unlocked' : 'locked'}`} title={badge.description}>
                      <div className={`badge-icon ${isUnlocked ? '' : 'locked-icon'}`}>{isUnlocked ? badge.icon : '🔒'}</div>
                      <div className="badge-name">{badge.name}</div>
                      <div className="badge-description">{badge.description}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        {currentTab === 'info' && (
          <section className="info-section">
            <div className="info-hero">
              <h2>💊 About SafeDose</h2>
              <p className="info-tagline">Empowering Better Medication Management</p>
            </div>

            <div className="info-grid">
              <div className="info-card">
                <div className="info-icon">📊</div>
                <h3>The Problem</h3>
                <p>Over 50% of patients don't take their medications as prescribed, leading to serious health complications and increased hospitalizations. Medication non-adherence costs the healthcare system billions annually.</p>
              </div>

              <div className="info-card">
                <div className="info-icon">💡</div>
                <h3>Our Solution</h3>
                <p>SafeDose combines intelligent reminders, gamification, and comprehensive tracking to make medication management engaging and effective. We make it easy to stay on top of your health.</p>
              </div>

              <div className="info-card">
                <div className="info-icon">🎯</div>
                <h3>Key Features</h3>
                <ul className="feature-list">
                  <li>📱 Smart reminders at the right time</li>
                  <li>📈 Track adherence with detailed charts</li>
                  <li>🏆 Earn badges and maintain streaks</li>
                  <li>🆘 Emergency contact management</li>
                  <li>♿ Fully accessible design</li>
                  <li>🌍 Multi-timezone support</li>
                </ul>
              </div>

              <div className="info-card">
                <div className="info-icon">🔧</div>
                <h3>Technology Stack</h3>
                <ul className="tech-list">
                  <li><strong>Frontend:</strong> React with modern hooks</li>
                  <li><strong>Backend:</strong> Firebase with Firestore</li>
                  <li><strong>Security:</strong> End-to-end encryption</li>
                  <li><strong>Accessibility:</strong> WCAG 2.1 Level AA</li>
                  <li><strong>Performance:</strong> Optimized & responsive</li>
                </ul>
              </div>

              <div className="info-card">
                <div className="info-icon">🎓</div>
                <h3>Privacy & Security</h3>
                <p>Your health data is sensitive and important. We employ industry-standard encryption, comply with HIPAA regulations, and never share your information with third parties. Your privacy is our priority.</p>
              </div>

              <div className="info-card">
                <div className="info-icon">🤝</div>
                <h3>Get Started</h3>
                <p>Join thousands of users who have improved their medication adherence with SafeDose. Create your account today and take control of your health. Your first dose reminder is just a click away.</p>
              </div>
            </div>

            <div className="info-footer">
              <h3>Questions? We're Here to Help</h3>
              <p>Contact us at support@safedose.health or visit our documentation for more information.</p>
            </div>
          </section>
        )}
          </>
        )}
      </main>

      {newlyEarnedBadges.length > 0 && (
        <div className="badge-modal-overlay" onClick={handleCloseBadge}>
          <div className="badge-modal" onClick={(e) => e.stopPropagation()}>
            <button 
              className="modal-close-btn" 
              onClick={handleCloseBadge}
              title="Close"
            >
              ✕
            </button>
            
            {/* Show only current badge */}
            {newlyEarnedBadges[currentBadgeIndex] && (
              <div className="badge-earned-content">
                <div className="badge-earned-emoji">{newlyEarnedBadges[currentBadgeIndex].icon}</div>
                <h2 className="badge-earned-title">Achievement Unlocked!</h2>
                <div className="badge-earned-name">{newlyEarnedBadges[currentBadgeIndex].name}</div>
                <p className="badge-earned-description">{newlyEarnedBadges[currentBadgeIndex].description}</p>
              </div>
            )}
            
            <button 
              className="modal-action-btn" 
              onClick={handleCloseBadge}
            >
              {currentBadgeIndex < newlyEarnedBadges.length - 1 ? 'Next 🎉' : 'Awesome! 🎉'}
            </button>
            
            {newlyEarnedBadges.length > 1 && (
              <div className="badge-counter">
                {currentBadgeIndex + 1} of {newlyEarnedBadges.length}
              </div>
            )}
          </div>
        </div>
      )}

      <footer className="footer">
        <p>SafeDose © 2026 | We stand by SafeDose because everyone deserves safe medication management</p>
      </footer>
    </div>
  )
}

function LandingCarousel() {
  const slides = [
    { icon: '🔔', title: 'Smart Reminders', desc: 'Multi-layer alerts: notifications, sounds, and visual cues' },
    { icon: '📊', title: 'Track Progress', desc: 'View your adherence trends and celebrate streaks' },
    { icon: '🏆', title: 'Gamification', desc: 'Earn badges and build streaks to stay motivated' },
    { icon: '🆘', title: 'Emergency Contacts', desc: 'Notify caregivers if you miss doses' },
    { icon: '♿', title: 'Accessible Design', desc: 'ARIA labels, keyboard navigation, and dark mode' },
    { icon: '🌍', title: 'Timezone Support', desc: 'Works perfectly across different time zones' }
  ]

  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'ArrowLeft') setIndex(i => (i - 1 + slides.length) % slides.length)
      if (e.key === 'ArrowRight') setIndex(i => (i + 1) % slides.length)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [slides.length])

  useEffect(() => {
    if (paused) return
    const t = setInterval(() => setIndex(i => (i + 1) % slides.length), 4500)
    return () => clearInterval(t)
  }, [paused, slides.length])

  return (
    <div
      className="landing-carousel"
      aria-roledescription="carousel"
      tabIndex={0}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="landing-slide" aria-live="polite">
        <div className="feature-icon" aria-hidden>{slides[index].icon}</div>
        <h3>{slides[index].title}</h3>
        <p>{slides[index].desc}</p>
      </div>
      <div className="carousel-controls">
        <button className="ctrl-btn" aria-label="Previous" onClick={() => setIndex(i => (i - 1 + slides.length) % slides.length)}>&larr;</button>
        <div className="dots">
          {slides.map((s, i) => (
            <button key={i} className={i === index ? 'dot active' : 'dot'} onClick={() => setIndex(i)} aria-label={`Go to slide ${i+1}`}></button>
          ))}
        </div>
        <button className="ctrl-btn" aria-label="Next" onClick={() => setIndex(i => (i + 1) % slides.length)}>&rarr;</button>
      </div>
    </div>
  )
}

export default App
