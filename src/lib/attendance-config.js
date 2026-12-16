import siteConfig from "@/config/siteConfig";

// Fixed Geofence Configuration for Madrasa premises (driven by siteConfig.js)
export const MADRASA_LOCATION = {
  LATITUDE: siteConfig.campus.latitude,
  LONGITUDE: siteConfig.campus.longitude,
  RADIUS_METERS: siteConfig.campus.radiusMeters,
  MAX_ALLOWED_ACCURACY_METERS: siteConfig.campus.maxAllowedAccuracyMeters,
  ACCURACY_TOLERANCE_METERS: siteConfig.campus.accuracyToleranceMeters,
  NAME: siteConfig.campus.nameBn,
  ADDRESS: siteConfig.address.campusAddressBn,
};

/**
 * Safely merges a server-provided madrasaLocation override with the local fallback config.
 * Ensures client validation matches live backend env settings even across deployments.
 * @param {object|null} [overrideLocation]
 */
export function resolveMadrasaLocation(overrideLocation = null) {
  if (!overrideLocation || typeof overrideLocation !== "object") {
    return MADRASA_LOCATION;
  }

  const lat = Number(overrideLocation.LATITUDE ?? overrideLocation.lat);
  const lng = Number(overrideLocation.LONGITUDE ?? overrideLocation.lng);
  const radius = Number(
    overrideLocation.RADIUS_METERS ?? overrideLocation.radiusMeters
  );
  const maxAcc = Number(
    overrideLocation.MAX_ALLOWED_ACCURACY_METERS ??
      overrideLocation.maxAllowedAccuracyMeters
  );
  const accTol = Number(
    overrideLocation.ACCURACY_TOLERANCE_METERS ??
      overrideLocation.accuracyToleranceMeters
  );

  return {
    ...MADRASA_LOCATION,
    LATITUDE: Number.isFinite(lat) ? lat : MADRASA_LOCATION.LATITUDE,
    LONGITUDE: Number.isFinite(lng) ? lng : MADRASA_LOCATION.LONGITUDE,
    RADIUS_METERS:
      Number.isFinite(radius) && radius > 0
        ? radius
        : MADRASA_LOCATION.RADIUS_METERS,
    MAX_ALLOWED_ACCURACY_METERS:
      Number.isFinite(maxAcc) && maxAcc > 0
        ? maxAcc
        : MADRASA_LOCATION.MAX_ALLOWED_ACCURACY_METERS,
    ACCURACY_TOLERANCE_METERS:
      Number.isFinite(accTol) && accTol >= 0
        ? accTol
        : MADRASA_LOCATION.ACCURACY_TOLERANCE_METERS,
    NAME: overrideLocation.NAME || MADRASA_LOCATION.NAME,
    ADDRESS: overrideLocation.ADDRESS || MADRASA_LOCATION.ADDRESS,
  };
}

// Attendance Schedule & Rules (Teachers)
// Office Hours: Morning 8:40 AM to 12:00 PM (12:00)
export const ATTENDANCE_RULES = {
  OFFICE_START_HOUR: 8,
  OFFICE_START_MINUTE: 40,
  ON_TIME_CHECKIN_CUTOFF_HOUR: 8,
  ON_TIME_CHECKIN_CUTOFF_MINUTE: 40, // <= 8:45 AM is 'On Time', > 8:45 AM is 'Late'
  OFFICE_END_HOUR: 12,
  OFFICE_END_MINUTE: 30, // >= 12:00 PM is 'On Time' departure, < 12:00 PM is 'Early'
};

// Staff Attendance Schedule & Rules (2 Terms Per Day)
// Term 1 (Morning Check-in): Last time is 5:30 AM
// Term 2 (Night Check-out): Window is 10:00 PM to 10:10 PM (22:00 to 22:10)
export const STAFF_ATTENDANCE_RULES = {
  // টার্ম ১: সকালের হাজিরা / চেক-ইন (সর্বশেষ সময় ভোর ৫:৩০)
  TERM_1_TITLE: "১ম টার্ম (সকালের প্রবেশ হাজিরা)",
  TERM_1_CUTOFF_HOUR: 6,
  TERM_1_CUTOFF_MINUTE: 30, // <= 05:30 AM 'On Time', > 05:30 AM 'Late'
  TERM_1_CUTOFF_LABEL: "ভোর ০৬:৩০ টা",

  // টার্ম ২: রাতের হাজিরা / চেক-আউট (রাত ১০:০০ থেকে ১০:১০)
  TERM_2_TITLE: "২য় টার্ম (রাতের প্রস্থান হাজিরা)",
  TERM_2_START_HOUR: 22,
  TERM_2_START_MINUTE: 0,
  TERM_2_END_HOUR: 22,
  TERM_2_END_MINUTE: 10,
  TERM_2_WINDOW_LABEL: "রাত ১০:০০ টা - ১০:১০ টা",
};

/**
 * Calculates distance between two GPS coordinates using the Haversine formula
 * @param {number} lat1 - Latitude of point 1
 * @param {number} lon1 - Longitude of point 1
 * @param {number} lat2 - Latitude of point 2
 * @param {number} lon2 - Longitude of point 2
 * @returns {number} Distance in meters
 */
export function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  if (
    typeof lat1 !== "number" ||
    typeof lon1 !== "number" ||
    typeof lat2 !== "number" ||
    typeof lon2 !== "number" ||
    !Number.isFinite(lat1) ||
    !Number.isFinite(lon1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lon2)
  ) {
    return Infinity;
  }

  const R = 6371e3; // Earth's mean radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;

  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1);
  const Δλ = toRad(lon2 - lon1);

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

  const clampedA = Math.min(1, Math.max(0, a));
  const c = 2 * Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA));

  return R * c;
}

/**
 * Validates whether user coordinates are within the madrasa geofence radius
 * @param {number} userLat
 * @param {number} userLng
 * @param {number} [customRadius]
 * @param {number} [accuracy]
 * @param {object} [targetLocation]
 * @returns {{ isInside: boolean, isValidCoords: boolean, distance: number, threshold: number, effectiveThreshold: number, accuracy: number }}
 */
export function isWithinMadrasaGeofence(
  userLat,
  userLng,
  customRadius,
  accuracy = 0,
  targetLocation = MADRASA_LOCATION
) {
  const location = resolveMadrasaLocation(targetLocation);
  const radiusNum =
    Number.isFinite(Number(customRadius)) && Number(customRadius) > 0
      ? Number(customRadius)
      : location.RADIUS_METERS;

  const latNum = Number(userLat);
  const lngNum = Number(userLng);

  if (
    !Number.isFinite(latNum) ||
    !Number.isFinite(lngNum) ||
    latNum < -90 ||
    latNum > 90 ||
    lngNum < -180 ||
    lngNum > 180 ||
    (latNum === 0 && lngNum === 0)
  ) {
    return {
      isInside: false,
      isValidCoords: false,
      distance: Infinity,
      threshold: radiusNum,
      effectiveThreshold: radiusNum,
      accuracy: Number(accuracy) || 0,
    };
  }

  const accNum =
    Number.isFinite(Number(accuracy)) && Number(accuracy) > 0
      ? Math.round(Number(accuracy))
      : 0;
  const distance = calculateDistanceMeters(
    latNum,
    lngNum,
    location.LATITUDE,
    location.LONGITUDE
  );

  const tolerance = Math.min(
    accNum,
    location.ACCURACY_TOLERANCE_METERS || 50
  );
  const roundedDistance = Math.round(distance);
  const effectiveThreshold = Math.round(radiusNum + tolerance);

  return {
    isInside: roundedDistance <= effectiveThreshold,
    isValidCoords: true,
    distance: roundedDistance,
    threshold: radiusNum,
    effectiveThreshold,
    accuracy: accNum,
  };
}

/**
 * Extract time parts in Asia/Dhaka timezone (UTC+6)
 * Ensures consistent time calculation irrespective of server or client OS timezone
 * @param {Date|string|number} date
 */
export function getDhakaTime(date = new Date()) {
  const dateObj = date instanceof Date ? date : new Date(date);

  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(dateObj);
  const map = {};
  for (const part of parts) {
    map[part.type] = part.value;
  }

  const year = map.year;
  const month = map.month;
  const day = map.day;
  const rawHour = parseInt(map.hour, 10);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = parseInt(map.minute, 10);
  const second = parseInt(map.second, 10);

  // YYYY-MM-DD
  const dateStr = `${year}-${month}-${day}`;
  const minutesSinceMidnight = hour * 60 + minute;

  return {
    dateStr,
    hour,
    minute,
    second,
    minutesSinceMidnight,
    formattedTime: `${hour.toString().padStart(2, "0")}:${minute
      .toString()
      .padStart(2, "0")}:${second.toString().padStart(2, "0")}`,
  };
}

/**
 * Evaluates arrival check-in status:
 * On or before 8:45 AM: 'On Time'
 * After 8:45 AM: 'Late'
 * @param {Date|string|number} date
 * @returns {'On Time'|'Late'}
 */
export function evaluateCheckInStatus(date = new Date()) {
  const { minutesSinceMidnight } = getDhakaTime(date);
  const cutoffMinutes =
    ATTENDANCE_RULES.ON_TIME_CHECKIN_CUTOFF_HOUR * 60 +
    ATTENDANCE_RULES.ON_TIME_CHECKIN_CUTOFF_MINUTE; // 8 * 60 + 45 = 525

  return minutesSinceMidnight <= cutoffMinutes ? "On Time" : "Late";
}

/**
 * Evaluates departure check-out status:
 * At or after 12:00 PM (12:00): 'On Time'
 * Before 12:00 PM: 'Early'
 * @param {Date|string|number} date
 * @returns {'On Time'|'Early'}
 */
export function evaluateCheckOutStatus(date = new Date()) {
  const { minutesSinceMidnight } = getDhakaTime(date);
  const cutoffMinutes =
    ATTENDANCE_RULES.OFFICE_END_HOUR * 60 +
    ATTENDANCE_RULES.OFFICE_END_MINUTE; // 12 * 60 + 0 = 720

  return minutesSinceMidnight >= cutoffMinutes ? "On Time" : "Early";
}

/**
 * Evaluates Staff Term 1 Check-In (Morning):
 * Last time is 5:30 AM (05:30)
 * On or before 5:30 AM: 'On Time' (সময়মতো)
 * After 5:30 AM: 'Late' (দেরিতে)
 * @param {Date|string|number} date
 * @returns {'On Time'|'Late'}
 */
export function evaluateStaffCheckInStatus(date = new Date()) {
  const { minutesSinceMidnight } = getDhakaTime(date);
  const cutoffMinutes =
    STAFF_ATTENDANCE_RULES.TERM_1_CUTOFF_HOUR * 60 +
    STAFF_ATTENDANCE_RULES.TERM_1_CUTOFF_MINUTE; // 5 * 60 + 30 = 330 (05:30 AM)

  return minutesSinceMidnight <= cutoffMinutes ? "On Time" : "Late";
}

/**
 * Evaluates Staff Term 2 Check-Out (Night):
 * Official window is 10:00 PM to 10:10 PM (22:00 to 22:10)
 * Before 10:00 PM (< 22:00): 'Early' (সময়ের পূর্বে প্রস্থান)
 * Between 10:00 PM and 10:10 PM (22:00 - 22:10): 'On Time' (নির্ধারিত সময়ে প্রস্থান)
 * After 10:10 PM (> 22:10): 'Overtime' (বিলম্বিত প্রস্থান / ওভারটাইম)
 * @param {Date|string|number} date
 * @returns {'On Time'|'Early'|'Overtime'}
 */
export function evaluateStaffCheckOutStatus(date = new Date()) {
  const { minutesSinceMidnight } = getDhakaTime(date);
  const startWindowMinutes =
    STAFF_ATTENDANCE_RULES.TERM_2_START_HOUR * 60 +
    STAFF_ATTENDANCE_RULES.TERM_2_START_MINUTE; // 22 * 60 + 0 = 1320 (10:00 PM)
  const endWindowMinutes =
    STAFF_ATTENDANCE_RULES.TERM_2_END_HOUR * 60 +
    STAFF_ATTENDANCE_RULES.TERM_2_END_MINUTE; // 22 * 60 + 10 = 1330 (10:10 PM)

  if (minutesSinceMidnight < startWindowMinutes) {
    return "Early";
  }
  if (minutesSinceMidnight <= endWindowMinutes) {
    return "On Time";
  }
  return "Overtime";
}

/**
 * Returns current phase information for Staff 2-term attendance
 * @param {Date|string|number} date
 */
export function getStaffShiftPhase(date = new Date()) {
  const { minutesSinceMidnight, formattedTime } = getDhakaTime(date);
  const t1Cutoff =
    STAFF_ATTENDANCE_RULES.TERM_1_CUTOFF_HOUR * 60 +
    STAFF_ATTENDANCE_RULES.TERM_1_CUTOFF_MINUTE; // 330
  const t2Start =
    STAFF_ATTENDANCE_RULES.TERM_2_START_HOUR * 60 +
    STAFF_ATTENDANCE_RULES.TERM_2_START_MINUTE; // 1320
  const t2End =
    STAFF_ATTENDANCE_RULES.TERM_2_END_HOUR * 60 +
    STAFF_ATTENDANCE_RULES.TERM_2_END_MINUTE; // 1330

  return {
    currentTime: formattedTime,
    isTerm1OnTime: minutesSinceMidnight <= t1Cutoff,
    isTerm2Open: minutesSinceMidnight >= t2Start && minutesSinceMidnight <= t2End,
    isTerm2Early: minutesSinceMidnight < t2Start,
    isTerm2Overtime: minutesSinceMidnight > t2End,
    term1CutoffTime: "06:30 AM",
    term2Window: "10:00 PM - 10:10 PM",
  };
}

// Residential Teachers (আবাসিক শিক্ষক) Attendance Rules - 3 Shifts
export const RESIDENTIAL_ATTENDANCE_RULES = {
  shift1: {
    id: "shift1",
    name: "১ম শিফট (সকাল)",
    nameEnglish: "Morning Shift",
    checkInStartHour: 4,
    checkInStartMinute: 0,
    checkInCutoffHour: 6,
    checkInCutoffMinute: 30, // Cutoff 5:30 AM (Late after 5:30 AM)
    checkInWindowLabel: "ভোর ০৪:০০ টা – ০৫:৩০ টা",
    checkOutStartHour: 7,
    checkOutStartMinute: 0,
    checkOutEndHour: 7,
    checkOutEndMinute: 10, // Early before 7:00 AM
    checkOutWindowLabel: "সকাল ০৭:০০ টা – ০৭:১০ টা",
  },
  shift2: {
    id: "shift2",
    name: "২য় শিফট (ক্লাস)",
    nameEnglish: "Class Shift",
    checkInStartHour: 7,
    checkInStartMinute: 15,
    checkInCutoffHour: 8,
    checkInCutoffMinute: 40, // Cutoff 8:45 AM (Late after 8:45 AM)
    checkInWindowLabel: "সকাল ০৮:৪০ এর পূর্বে",
    checkOutStartHour: 12,
    checkOutStartMinute: 0,
    checkOutEndHour: 12,
    checkOutEndMinute: 30, // Early before 12:00 PM
    checkOutWindowLabel: "দুপুর ১২:৩০ টা",
  },
  shift3: {
    id: "shift3",
    name: "৩য় শিফট (রাত/সন্ধ্যা)",
    nameEnglish: "Night Shift",
    checkInStartHour: 18,
    checkInStartMinute: 10,
    checkInCutoffHour: 18,
    checkInCutoffMinute: 20, // Cutoff 6:20 PM (Late after 6:20 PM)
    checkInWindowLabel: "সন্ধ্যা ০৬:১০ টা – ০৬:২০ টা",
    checkOutStartHour: 22,
    checkOutStartMinute: 0,
    checkOutEndHour: 22,
    checkOutEndMinute: 10, // Early before 10:00 PM
    checkOutWindowLabel: "রাত ১০:০০ টা – ১০:১০ টা",
  },
};

// Hifz Teachers (হিফজ শিক্ষক) Attendance Rules - 3 Shifts
export const HIFZ_ATTENDANCE_RULES = {
  shift1: {
    id: "shift1",
    name: "১ম শিফট (সকাল)",
    nameEnglish: "Morning Shift",
    checkInStartHour: 4,
    checkInStartMinute: 0,
    checkInCutoffHour: 5,
    checkInCutoffMinute: 30, // Cutoff 5:30 AM (Late after 5:30 AM)
    checkInWindowLabel: "ভোর ০৪:০০ টা – ০৫:৩০ টা",
    checkOutStartHour: 9,
    checkOutStartMinute: 10,
    checkOutEndHour: 9,
    checkOutEndMinute: 30, // Early before 9:10 AM
    checkOutWindowLabel: "সকাল ০৯:১০ টা – ০৯:৩০ টা",
  },
  shift2: {
    id: "shift2",
    name: "২য় শিফট (দুপুর)",
    nameEnglish: "Noon Shift",
    checkInStartHour: 12,
    checkInStartMinute: 0,
    checkInCutoffHour: 14,
    checkInCutoffMinute: 20, // Cutoff 2:20 PM (Late after 2:20 PM)
    checkInWindowLabel: "দুপুর ১২:০০ টা – ০২:২০ টা",
    checkOutStartHour: 16,
    checkOutStartMinute: 10,
    checkOutEndHour: 16,
    checkOutEndMinute: 20, // Early before 4:10 PM
    checkOutWindowLabel: "বিকাল ০৪:১০ টা – ০৪:২০ টা",
  },
  shift3: {
    id: "shift3",
    name: "৩য় শিফট (রাত/সন্ধ্যা)",
    nameEnglish: "Night Shift",
    checkInStartHour: 18,
    checkInStartMinute: 10,
    checkInCutoffHour: 18,
    checkInCutoffMinute: 20, // Cutoff 6:20 PM (Late after 6:20 PM)
    checkInWindowLabel: "সন্ধ্যা ০৬:১০ টা – ০৬:২০ টা",
    checkOutStartHour: 22,
    checkOutStartMinute: 0,
    checkOutEndHour: 22,
    checkOutEndMinute: 10, // Early before 10:00 PM
    checkOutWindowLabel: "রাত ১০:০০ টা – ১০:১০ টা",
  },
};

/**
 * Categorizes a teacher designation into 'regular', 'residential', or 'hifz'
 * @param {string} designation
 * @returns {'regular'|'residential'|'hifz'}
 */
export function getTeacherCategory(designation = "") {
  const norm = String(designation || "").trim();
  if (norm.includes("হিফজ") || norm.includes("হিফয") || norm.includes("হিফ্জ") || /hifz|hifdh/i.test(norm)) {
    return "hifz";
  }
  // Check 'অনাবাসিক' before 'আবাসিক' because 'অনাবাসিক' contains 'আবাসিক'
  if (norm.includes("অনাবাসিক") || /non-residential/i.test(norm)) {
    return "regular";
  }
  if (norm.includes("আবাসিক") || /residential/i.test(norm)) {
    return "residential";
  }
  return "regular";
}

/**
 * Returns shift rules dictionary for the category or null if regular
 * @param {'regular'|'residential'|'hifz'} category
 */
export function getTeacherShiftRules(category) {
  if (category === "residential") return RESIDENTIAL_ATTENDANCE_RULES;
  if (category === "hifz") return HIFZ_ATTENDANCE_RULES;
  return null;
}

/**
 * Evaluates shift check-in status
 * @param {'regular'|'residential'|'hifz'} category
 * @param {string} shiftId ('shift1'|'shift2'|'shift3')
 * @param {Date|string|number} date
 */
export function evaluateTeacherShiftCheckIn(category, shiftId = "shift1", date = new Date()) {
  const { minutesSinceMidnight } = getDhakaTime(date);

  if (category === "regular" || !category) {
    const cutoffMinutes =
      ATTENDANCE_RULES.ON_TIME_CHECKIN_CUTOFF_HOUR * 60 +
      ATTENDANCE_RULES.ON_TIME_CHECKIN_CUTOFF_MINUTE;
    const isLate = minutesSinceMidnight > cutoffMinutes;
    return {
      status: isLate ? "Late" : "On Time",
      isLate,
      cutoffMinutes,
    };
  }

  const rulesMap = getTeacherShiftRules(category);
  const shiftRule = rulesMap ? rulesMap[shiftId] : null;

  if (!shiftRule) {
    return { status: "On Time", isLate: false };
  }

  const cutoff = shiftRule.checkInCutoffHour * 60 + shiftRule.checkInCutoffMinute;
  const isLate = minutesSinceMidnight > cutoff;

  return {
    status: isLate ? "Late" : "On Time",
    isLate,
    cutoffMinutes: cutoff,
    shift: shiftRule,
  };
}

/**
 * Evaluates shift check-out status
 * @param {'regular'|'residential'|'hifz'} category
 * @param {string} shiftId ('shift1'|'shift2'|'shift3')
 * @param {Date|string|number} date
 */
export function evaluateTeacherShiftCheckOut(category, shiftId = "shift1", date = new Date()) {
  const { minutesSinceMidnight } = getDhakaTime(date);

  if (category === "regular" || !category) {
    const startOutMinutes =
      ATTENDANCE_RULES.OFFICE_END_HOUR * 60 + ATTENDANCE_RULES.OFFICE_END_MINUTE;
    const isEarly = minutesSinceMidnight < startOutMinutes;
    return {
      status: isEarly ? "Early" : "On Time",
      isEarly,
      startOutMinutes,
    };
  }

  const rulesMap = getTeacherShiftRules(category);
  const shiftRule = rulesMap ? rulesMap[shiftId] : null;

  if (!shiftRule) {
    return { status: "On Time", isEarly: false };
  }

  const startOut = shiftRule.checkOutStartHour * 60 + shiftRule.checkOutStartMinute;
  const isEarly = minutesSinceMidnight < startOut;

  return {
    status: isEarly ? "Early" : "On Time",
    isEarly,
    startOutMinutes: startOut,
    shift: shiftRule,
  };
}

/**
 * Determines current active shift based on time of day
 * @param {'regular'|'residential'|'hifz'} category
 * @param {Date|string|number} date
 */
export function getActiveTeacherShift(category, date = new Date()) {
  if (category === "regular" || !category) {
    return null;
  }
  const { minutesSinceMidnight } = getDhakaTime(date);

  if (category === "residential") {
    // shift1 check-out is 07:10 (430m). Up to 450m (07:30 AM), consider shift1.
    if (minutesSinceMidnight < 450) return "shift1";
    // shift2 check-out is 12:00 (720m). Up to 900m (15:00 / 03:00 PM), consider shift2.
    if (minutesSinceMidnight < 900) return "shift2";
    // Remaining is shift3 (evening/night).
    return "shift3";
  }

  if (category === "hifz") {
    // shift1 check-out is 09:30 (570m). Up to 630m (10:30 AM), consider shift1.
    if (minutesSinceMidnight < 630) return "shift1";
    // shift2 check-out is 16:20 (980m). Up to 1020m (17:00 / 05:00 PM), consider shift2.
    if (minutesSinceMidnight < 1020) return "shift2";
    // Remaining is shift3.
    return "shift3";
  }

  return "shift1";
}

/**
 * Converts English digits in a value to Bengali digits
 * @param {string|number} num
 * @returns {string}
 */
export function toBengaliNumber(num) {
  if (num === null || num === undefined) return "";
  const banglaDigits = {
    0: "০",
    1: "১",
    2: "২",
    3: "৩",
    4: "৪",
    5: "৫",
    6: "৬",
    7: "৭",
    8: "৮",
    9: "৯",
  };
  return String(num).replace(/[0-9]/g, (digit) => banglaDigits[digit]);
}

/**
 * Formats a Date in Asia/Dhaka timezone with seconds (e.g. "08:04:12 AM")
 * @param {Date|string|number} date
 * @returns {string}
 */
export function formatDhakaTimeWithSeconds(date) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Dhaka",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(date instanceof Date ? date : new Date(date));
  } catch {
    return "--:--:--";
  }
}

/**
 * Formats a timestamp in Asia/Dhaka timezone without seconds (e.g. "08:04 AM")
 * @param {string|Date|number} isoString
 * @returns {string}
 */
export function formatDhakaTimeOnly(isoString) {
  if (!isoString) return "--:--";
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Dhaka",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(isoString));
  } catch {
    return "--:--";
  }
}

/**
 * Formats a date in bn-BD locale (Asia/Dhaka timezone) with full weekday, year, month, day
 * @param {string|Date|number} isoStringOrDate
 * @returns {string}
 */
export function formatDhakaDateBangla(isoStringOrDate) {
  if (!isoStringOrDate) return "";
  try {
    return new Intl.DateTimeFormat("bn-BD", {
      timeZone: "Asia/Dhaka",
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(
      typeof isoStringOrDate === "string"
        ? new Date(isoStringOrDate)
        : isoStringOrDate
    );
  } catch {
    return "";
  }
}

/**
 * Formats a "YYYY-MM" string into Bangla month name and year
 * @param {string} monthStr
 * @param {boolean} [useBengaliDigits=false]
 * @returns {string}
 */
export function formatMonthBangla(monthStr, useBengaliDigits = false) {
  if (!monthStr) return "";
  const [year, month] = monthStr.split("-");
  const monthNames = [
    "জানুয়ারি",
    "ফেব্রুয়ারি",
    "মার্চ",
    "এপ্রিল",
    "মে",
    "জুন",
    "জুলাই",
    "আগস্ট",
    "সেপ্টেম্বর",
    "অক্টোবর",
    "নভেম্বর",
    "ডিসেম্বর",
  ];
  const monthIndex = parseInt(month, 10) - 1;
  const fallbackMonth = useBengaliDigits ? toBengaliNumber(month) : month;
  const formattedYear = useBengaliDigits ? toBengaliNumber(year) : year;
  return `${monthNames[monthIndex] || fallbackMonth} ${formattedYear}`;
}

/**
 * Calculates working hours between check-in and check-out ISO strings
 * @param {string} checkInIso
 * @param {string} checkOutIso
 * @returns {string|null}
 */
export function calculateWorkDuration(checkInIso, checkOutIso) {
  if (!checkInIso || !checkOutIso) return null;
  const diffMs = new Date(checkOutIso) - new Date(checkInIso);
  if (diffMs <= 0) return "০ মি.";
  const totalMinutes = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins} মি.`;
  return `${hours} ঘণ্টা ${mins} মি.`;
}

