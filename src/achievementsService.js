// Achievement badges and gamification logic

export const BADGES = {
  FIRST_DOSE: {
    id: 'first_dose',
    name: 'First Steps',
    description: 'Take your first medication dose',
    icon: '🎯',
    condition: (stats) => stats.totalDosesTaken >= 1
  },
  STREAK_7: {
    id: 'streak_7',
    name: '7-Day Streak',
    description: 'Maintain a 7-day medication streak',
    icon: '🔥',
    condition: (stats) => stats.currentStreak >= 7
  },
  STREAK_30: {
    id: 'streak_30',
    name: 'Dedicated',
    description: 'Maintain a 30-day medication streak',
    icon: '💪',
    condition: (stats) => stats.currentStreak >= 30
  },
  STREAK_100: {
    id: 'streak_100',
    name: 'Unstoppable',
    description: 'Maintain a 100-day medication streak',
    icon: '⭐',
    condition: (stats) => stats.currentStreak >= 100
  },
  PERFECT_WEEK: {
    id: 'perfect_week',
    name: 'Perfect Week',
    description: 'Take all scheduled medications for a full week',
    icon: '✨',
    condition: (stats) => stats.perfectWeeks >= 1
  },
  MILESTONE_100_DOSES: {
    id: 'milestone_100',
    name: '100 Doses',
    description: 'Take 100 medication doses',
    icon: '💯',
    condition: (stats) => stats.totalDosesTaken >= 100
  },
  MILESTONE_500_DOSES: {
    id: 'milestone_500',
    name: '500 Doses',
    description: 'Take 500 medication doses',
    icon: '🏆',
    condition: (stats) => stats.totalDosesTaken >= 500
  },
  MILESTONE_1000_DOSES: {
    id: 'milestone_1000',
    name: '1000 Doses',
    description: 'Take 1000 medication doses',
    icon: '👑',
    condition: (stats) => stats.totalDosesTaken >= 1000
  },
  HIGH_ADHERENCE: {
    id: 'high_adherence',
    name: 'Reliable',
    description: 'Achieve 90% adherence rate',
    icon: '📈',
    condition: (stats) => stats.adherenceRate >= 90
  },
  COMEBACK: {
    id: 'comeback',
    name: 'Comeback Kid',
    description: 'Start a new streak after breaking one',
    icon: '🔄',
    condition: (stats) => stats.bestStreak >= 7 && stats.currentStreak >= 3
  },
  CONSISTENT: {
    id: 'consistent',
    name: 'Consistent',
    description: 'Achieve 100+ day best streak',
    icon: '📊',
    condition: (stats) => stats.bestStreak >= 100
  },
  EARLY_BIRD: {
    id: 'early_bird',
    name: 'Early Bird',
    description: 'Take medication before 8 AM for 5 consecutive days',
    icon: '🌅',
    condition: (stats) => stats.earlyBirdDays >= 5
  },
  NIGHT_OWL: {
    id: 'night_owl',
    name: 'Night Owl',
    description: 'Take medication after 8 PM for 5 consecutive days',
    icon: '🌙',
    condition: (stats) => stats.nightOwlDays >= 5
  }
}

// Calculate achievement stats from medication history
export const calculateStats = (medicationHistory, streak) => {
  const totalDosesTaken = medicationHistory.filter(h => h.status === 'taken').length
  const totalDoses = medicationHistory.length
  const adherenceRate = totalDoses > 0 ? Math.round((totalDosesTaken / totalDoses) * 100) : 0
  
  // Calculate perfect weeks
  const perfectWeeks = calculatePerfectWeeks(medicationHistory)
  
  // Calculate consecutive early bird and night owl days
  const { earlyBirdDays, nightOwlDays } = calculateTimeBasedStats(medicationHistory)
  
  return {
    totalDosesTaken,
    totalDoses,
    adherenceRate,
    currentStreak: streak?.current || 0,
    bestStreak: streak?.best || 0,
    perfectWeeks,
    earlyBirdDays,
    nightOwlDays
  }
}

// Calculate number of perfect weeks (weeks with 100% adherence)
const calculatePerfectWeeks = (medicationHistory) => {
  if (medicationHistory.length === 0) return 0
  
  const weeksMap = new Map()
  
  medicationHistory.forEach(entry => {
    const date = new Date(entry.time)
    const weekNumber = getWeekNumber(date)
    const year = date.getFullYear()
    const key = `${year}-${weekNumber}`
    
    if (!weeksMap.has(key)) {
      weeksMap.set(key, { taken: 0, total: 0 })
    }
    
    const weekData = weeksMap.get(key)
    weekData.total++
    if (entry.status === 'taken') {
      weekData.taken++
    }
  })
  
  let perfectWeeks = 0
  weeksMap.forEach(weekData => {
    if (weekData.taken === weekData.total && weekData.total > 0) {
      perfectWeeks++
    }
  })
  
  return perfectWeeks
}

// Get week number from date
const getWeekNumber = (date) => {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1)
  const pastDaysOfYear = (date - firstDayOfYear) / 86400000
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
}

// Calculate consecutive days for time-based badges
const calculateTimeBasedStats = (medicationHistory) => {
  let earlyBirdDays = 0
  let nightOwlDays = 0
  
  if (medicationHistory.length === 0) return { earlyBirdDays, nightOwlDays }
  
  // Sort history by date
  const sortedHistory = medicationHistory
    .filter(h => h.status === 'taken')
    .sort((a, b) => new Date(a.time) - new Date(b.time))
  
  if (sortedHistory.length === 0) return { earlyBirdDays, nightOwlDays }
  
  // Track early bird consecutive days
  let currentEarlyBirdStreak = 0
  let currentNightOwlStreak = 0
  let lastDate = null
  
  sortedHistory.forEach(entry => {
    const date = new Date(entry.time)
    const hour = date.getHours()
    const dateStr = date.toDateString()
    
    if (lastDate === null || lastDate !== dateStr) {
      // New day
      if (hour < 8) {
        currentEarlyBirdStreak++
        earlyBirdDays = Math.max(earlyBirdDays, currentEarlyBirdStreak)
      } else if (hour >= 20) {
        currentNightOwlStreak++
        nightOwlDays = Math.max(nightOwlDays, currentNightOwlStreak)
      }
      
      lastDate = dateStr
    }
  })
  
  return { earlyBirdDays, nightOwlDays }
}

// Get unlocked badges based on stats
export const getUnlockedBadges = (stats) => {
  return Object.values(BADGES).filter(badge => badge.condition(stats))
}

// Update streak based on medication taken
export const updateStreakOnDoseTaken = (currentStreak, lastTakenDate) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const last = lastTakenDate ? new Date(lastTakenDate) : null
  if (last) last.setHours(0, 0, 0, 0)
  
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  
  // Check if this is a new day
  const today_str = today.toDateString()
  const last_str = last ? last.toDateString() : null
  
  if (last_str === today_str) {
    // Already took medication today
    return currentStreak
  }
  
  if (last_str === yesterday.toDateString()) {
    // Continuing the streak
    return (currentStreak.current || 0) + 1
  }
  
  // Starting a new streak or breaking the old one
  return 1
}

// Check if streak was broken
export const checkStreakBroken = (lastTakenDate) => {
  if (!lastTakenDate) return false
  
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const last = new Date(lastTakenDate)
  last.setHours(0, 0, 0, 0)
  
  const daysDiff = Math.floor((today - last) / (1000 * 60 * 60 * 24))
  
  // If more than 1 day has passed, streak is broken
  return daysDiff > 1
}

// Helper function to get badge by ID
export const getBadgeById = (badgeId) => {
  return Object.values(BADGES).find(badge => badge.id === badgeId)
}

