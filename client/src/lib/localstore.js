const STORAGE_KEYS = {
  assignments: 'ontimely_v1_assignments',
  courses: 'ontimely_v1_courses',
  sessionMeta: 'ontimely_v1_session_meta',
  profile: 'ontimely_v1_profile',
  syncQueue: 'ontimely_v1_sync_queue'
};

export const OFFLINE_USER = {
  id: 'offline-local-user',
  email: 'offline@local.host',
  user_metadata: {
    name: 'Student',
    current_year: '300',
    current_semester: 'First'
  }
};

export function readLocal(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeLocal(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to write to localStorage:', err);
  }
}

export function getLocalAssignments() {
  return readLocal(STORAGE_KEYS.assignments, []);
}

export function saveLocalAssignments(list) {
  writeLocal(STORAGE_KEYS.assignments, list);
}

export function getLocalCourses() {
  return readLocal(STORAGE_KEYS.courses, []);
}

export function saveLocalCourses(list) {
  writeLocal(STORAGE_KEYS.courses, list);
}

export function getLocalSessionMeta() {
  return readLocal(STORAGE_KEYS.sessionMeta, {
    current_year: '300',
    current_semester: 'First'
  });
}

export function saveLocalSessionMeta(meta) {
  writeLocal(STORAGE_KEYS.sessionMeta, meta);
}

export function getLocalProfile() {
  return readLocal(STORAGE_KEYS.profile, {
    name: 'Student',
    email: 'offline@local.host',
    avatar_url: ''
  });
}

export function saveLocalProfile(profile) {
  writeLocal(STORAGE_KEYS.profile, profile);
}

export function enqueueSyncOp(op) {
  const queue = readLocal(STORAGE_KEYS.syncQueue, []);
  queue.push({ ...op, queuedAt: new Date().toISOString() });
  writeLocal(STORAGE_KEYS.syncQueue, queue);
}

export function getSyncQueue() {
  return readLocal(STORAGE_KEYS.syncQueue, []);
}

export function clearSyncQueue() {
  writeLocal(STORAGE_KEYS.syncQueue, []);
}