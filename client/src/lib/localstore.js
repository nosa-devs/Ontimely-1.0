const STORAGE_KEYS = {
  assignments: 'ontimely_v1_assignments',
  courses: 'ontimely_v1_courses',
  sessionMeta: 'ontimely_v1_session_meta',
  profile: 'ontimely_v1_profile',
  syncQueue: 'ontimely_v1_sync_queue',
  offlineMode: 'ontimely_v1_offline_mode'
};

export const OFFLINE_USER = {
  id: 'offline-local-user',
  email: 'offline@local.host',
  user_metadata: {
    name: 'Student',
    avatar_url: '',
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

export function createLocalId(prefix = 'local') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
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

export function getOfflineModePref() {
  return readLocal(STORAGE_KEYS.offlineMode, false);
}

export function setOfflineModePref(enabled) {
  writeLocal(STORAGE_KEYS.offlineMode, Boolean(enabled));
}

export function enqueueSyncOp(op) {
  const queue = readLocal(STORAGE_KEYS.syncQueue, []);
  queue.push({ ...op, queuedAt: new Date().toISOString() });
  writeLocal(STORAGE_KEYS.syncQueue, queue);
}

export function getSyncQueue() {
  return readLocal(STORAGE_KEYS.syncQueue, []);
}

export function setSyncQueue(queue) {
  writeLocal(STORAGE_KEYS.syncQueue, Array.isArray(queue) ? queue : []);
}

export function clearSyncQueue() {
  writeLocal(STORAGE_KEYS.syncQueue, []);
}

export function toUiUser(profile) {
  if (!profile) return null;
  const sessionMeta = getLocalSessionMeta();
  return {
    id: profile.id,
    email: profile.email,
    name: profile.name || '',
    avatar_url: profile.avatar_url || '',
    year_of_study: profile.year_of_study || sessionMeta.current_year || '100',
    current_semester:
      profile.current_semester || sessionMeta.current_semester || 'First',
    user_metadata: {
      name: profile.name || '',
      avatar_url: profile.avatar_url || '',
      current_year: profile.year_of_study || sessionMeta.current_year || '100',
      current_semester:
        profile.current_semester || sessionMeta.current_semester || 'First'
    }
  };
}
