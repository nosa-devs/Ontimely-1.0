import { loadCourses } from './repository.js';

export async function fetchUserCourses(userId, offlineOnly = false) {
  if (!userId && !offlineOnly) {
    return { data: [], error: null };
  }
  return loadCourses({ offlineOnly });
}
