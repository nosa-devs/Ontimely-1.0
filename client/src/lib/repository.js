import { apiRequest, isOfflineFallbackError } from './api.js';
import {
  createLocalId,
  enqueueSyncOp,
  getLocalAssignments,
  getLocalCourses,
  getLocalProfile,
  getLocalSessionMeta,
  getSyncQueue,
  saveLocalAssignments,
  saveLocalCourses,
  saveLocalProfile,
  saveLocalSessionMeta,
  setSyncQueue
} from './localstore.js';

function normalizeCourseRow(row) {
  if (!row) return null;
  const lecturers = row.lecturers ?? row.lecturer ?? '';
  return {
    ...row,
    lecturers,
    lecturer: lecturers
  };
}

export async function loadCourses({ offlineOnly = false } = {}) {
  const cached = getLocalCourses().map(normalizeCourseRow);
  if (offlineOnly) {
    return { data: cached, error: null, fromCache: true };
  }

  try {
    const res = await apiRequest('/courses');
    const list = (Array.isArray(res?.courses) ? res.courses : []).map(
      normalizeCourseRow
    );
    saveLocalCourses(list);
    return { data: list, error: null, fromCache: false };
  } catch (err) {
    console.warn('Courses fetch failed, using localStorage:', err.message);
    return { data: cached, error: err, fromCache: true };
  }
}

export async function loadAssignments({ offlineOnly = false } = {}) {
  const cached = getLocalAssignments();
  if (offlineOnly) {
    return { data: cached, error: null, fromCache: true };
  }

  try {
    const res = await apiRequest('/assignments');
    const list = Array.isArray(res?.assignments) ? res.assignments : [];
    saveLocalAssignments(list);
    return { data: list, error: null, fromCache: false };
  } catch (err) {
    console.warn('Assignments fetch failed, using localStorage:', err.message);
    return { data: cached, error: err, fromCache: true };
  }
}

export async function saveProfile({ updates, offlineOnly = false }) {
  const currentProfile = getLocalProfile();
  const nextProfile = {
    ...currentProfile,
    ...(updates.name !== undefined ? { name: updates.name } : {}),
    ...(updates.avatar_url !== undefined ? { avatar_url: updates.avatar_url } : {}),
    ...(updates.year_of_study !== undefined
      ? { year_of_study: updates.year_of_study }
      : {}),
    ...(updates.current_semester !== undefined
      ? { current_semester: updates.current_semester }
      : {})
  };
  saveLocalProfile(nextProfile);

  if (
    updates.year_of_study !== undefined ||
    updates.current_semester !== undefined
  ) {
    const currentMeta = getLocalSessionMeta();
    saveLocalSessionMeta({
      current_year: updates.year_of_study ?? currentMeta.current_year,
      current_semester: updates.current_semester ?? currentMeta.current_semester
    });
  }

  if (offlineOnly) {
    enqueueSyncOp({ type: 'update_profile', payload: updates });
    return { profile: nextProfile, queued: true };
  }

  try {
    const res = await apiRequest('/profile', {
      method: 'PATCH',
      body: updates
    });
    const saved = res?.profile || nextProfile;
    saveLocalProfile(saved);
    return { profile: saved, queued: false };
  } catch (err) {
    if (isOfflineFallbackError(err)) {
      enqueueSyncOp({ type: 'update_profile', payload: updates });
      return { profile: nextProfile, queued: true };
    }
    return { error: err.message };
  }
}

export async function createCourses({ courses, userId, offlineOnly = false }) {
  const nowIso = new Date().toISOString();
  const localRows = courses.map((item) =>
    normalizeCourseRow({
      id: item.id || createLocalId('course'),
      user_id: userId,
      title: (item.title || '').trim(),
      lecturers: (item.lecturers ?? item.lecturer ?? '').trim(),
      semester: item.semester ?? null,
      year_of_study: item.year_of_study ?? null,
      created_at: item.created_at || nowIso
    })
  );

  if (localRows.length === 0) {
    return { courses: [], queued: false };
  }

  if (offlineOnly) {
    enqueueSyncOp({ type: 'insert_courses', payload: localRows });
    const nextList = [...getLocalCourses().map(normalizeCourseRow), ...localRows];
    saveLocalCourses(nextList);
    return { courses: localRows, queued: true };
  }

  try {
    const res = await apiRequest('/courses', {
      method: 'POST',
      body: {
        courses: localRows.map((c) => ({
          title: c.title,
          lecturers: c.lecturers,
          semester: c.semester,
          year_of_study: c.year_of_study
        }))
      }
    });
    const inserted = (Array.isArray(res?.courses) ? res.courses : []).map(
      normalizeCourseRow
    );
    const nextList = [...getLocalCourses().map(normalizeCourseRow), ...inserted];
    saveLocalCourses(nextList);
    return { courses: inserted, queued: false };
  } catch (err) {
    if (isOfflineFallbackError(err)) {
      enqueueSyncOp({ type: 'insert_courses', payload: localRows });
      const nextList = [...getLocalCourses().map(normalizeCourseRow), ...localRows];
      saveLocalCourses(nextList);
      return { courses: localRows, queued: true };
    }
    return { error: err.message };
  }
}

export async function updateCourse({ id, updates, offlineOnly = false }) {
  const nextTitle = (updates.title ?? '').trim();
  const nextLecturers = (updates.lecturers ?? updates.lecturer ?? '').trim();

  const applyLocal = (replacement) => {
    const nextList = getLocalCourses()
      .map(normalizeCourseRow)
      .map((item) =>
        String(item.id) === String(id)
          ? normalizeCourseRow(
              replacement || {
                ...item,
                title: nextTitle || item.title,
                lecturers: nextLecturers
              }
            )
          : item
      );
    saveLocalCourses(nextList);
    return nextList.find((item) => String(item.id) === String(id));
  };

  if (offlineOnly) {
    enqueueSyncOp({
      type: 'update_course',
      payload: { id, title: nextTitle, lecturers: nextLecturers }
    });
    return { course: applyLocal(), queued: true };
  }

  try {
    const res = await apiRequest(`/courses/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: {
        title: nextTitle,
        lecturers: nextLecturers,
        ...(updates.semester !== undefined ? { semester: updates.semester } : {}),
        ...(updates.year_of_study !== undefined
          ? { year_of_study: updates.year_of_study }
          : {})
      }
    });
    return { course: applyLocal(res?.course), queued: false };
  } catch (err) {
    if (isOfflineFallbackError(err)) {
      enqueueSyncOp({
        type: 'update_course',
        payload: { id, title: nextTitle, lecturers: nextLecturers }
      });
      return { course: applyLocal(), queued: true };
    }
    return { error: err.message };
  }
}

export async function deleteCourse({ id, offlineOnly = false }) {
  const applyLocal = () => {
    const nextCourses = getLocalCourses().filter(
      (item) => String(item.id) !== String(id)
    );
    saveLocalCourses(nextCourses);
  };

  if (offlineOnly) {
    enqueueSyncOp({ type: 'delete_course', payload: { id } });
    applyLocal();
    return { ok: true, queued: true };
  }

  try {
    await apiRequest(`/courses/${encodeURIComponent(id)}`, { method: 'DELETE' });
    applyLocal();
    return { ok: true, queued: false };
  } catch (err) {
    if (isOfflineFallbackError(err)) {
      enqueueSyncOp({ type: 'delete_course', payload: { id } });
      applyLocal();
      return { ok: true, queued: true };
    }
    return { error: err.message };
  }
}

export async function createAssignment({ payload, offlineOnly = false }) {
  const localRow = {
    id: payload.id || createLocalId('assignment'),
    user_id: payload.user_id,
    course_id: payload.course_id,
    title: payload.title,
    due_at: payload.due_at,
    priority: payload.priority ?? null,
    completed: Boolean(payload.completed),
    completed_at: payload.completed_at ?? null,
    description: (payload.description || '').slice(0, 500),
    created_at: payload.created_at || new Date().toISOString(),
    updated_at: payload.updated_at || new Date().toISOString()
  };

  if (offlineOnly) {
    enqueueSyncOp({ type: 'create_assignment', payload: localRow });
    saveLocalAssignments([localRow, ...getLocalAssignments()]);
    return { assignment: localRow, queued: true };
  }

  try {
    const res = await apiRequest('/assignments', {
      method: 'POST',
      body: {
        course_id: localRow.course_id,
        title: localRow.title,
        due_at: localRow.due_at,
        priority: localRow.priority,
        completed: localRow.completed,
        description: localRow.description
      }
    });
    const created = res?.assignment || localRow;
    saveLocalAssignments([created, ...getLocalAssignments()]);
    return { assignment: created, queued: false };
  } catch (err) {
    if (isOfflineFallbackError(err)) {
      enqueueSyncOp({ type: 'create_assignment', payload: localRow });
      saveLocalAssignments([localRow, ...getLocalAssignments()]);
      return { assignment: localRow, queued: true };
    }
    return { error: err.message };
  }
}

export async function updateAssignment({ id, updates, offlineOnly = false }) {
  const applyLocal = (replacement) => {
    const nextList = getLocalAssignments().map((item) =>
      String(item.id) === String(id)
        ? replacement || { ...item, ...updates, updated_at: new Date().toISOString() }
        : item
    );
    saveLocalAssignments(nextList);
    return nextList.find((item) => String(item.id) === String(id));
  };

  if (offlineOnly) {
    enqueueSyncOp({ type: 'update_assignment', payload: { id, ...updates } });
    return { assignment: applyLocal(), queued: true };
  }

  try {
    const res = await apiRequest(`/assignments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: updates
    });
    return { assignment: applyLocal(res?.assignment), queued: false };
  } catch (err) {
    if (isOfflineFallbackError(err)) {
      enqueueSyncOp({ type: 'update_assignment', payload: { id, ...updates } });
      return { assignment: applyLocal(), queued: true };
    }
    return { error: err.message };
  }
}

export async function completeAssignment({ id, completedAt, offlineOnly = false }) {
  return updateAssignment({
    id,
    updates: {
      completed: true,
      completed_at: completedAt || new Date().toISOString()
    },
    offlineOnly
  });
}

export async function deleteAssignment({ id, offlineOnly = false }) {
  const applyLocal = () => {
    saveLocalAssignments(
      getLocalAssignments().filter((item) => String(item.id) !== String(id))
    );
  };

  if (offlineOnly) {
    enqueueSyncOp({ type: 'delete_assignment', payload: { id } });
    applyLocal();
    return { ok: true, queued: true };
  }

  try {
    await apiRequest(`/assignments/${encodeURIComponent(id)}`, { method: 'DELETE' });
    applyLocal();
    return { ok: true, queued: false };
  } catch (err) {
    if (isOfflineFallbackError(err)) {
      enqueueSyncOp({ type: 'delete_assignment', payload: { id } });
      applyLocal();
      return { ok: true, queued: true };
    }
    return { error: err.message };
  }
}

export async function flushSyncQueue() {
  const queue = getSyncQueue();
  if (!Array.isArray(queue) || queue.length === 0) {
    return { flushed: 0, remaining: 0 };
  }

  const idMap = new Map();
  let flushed = 0;

  for (let i = 0; i < queue.length; i += 1) {
    const op = queue[i];
    try {
      if (op.type === 'update_profile' || op.type === 'update_session') {
        await apiRequest('/profile', {
          method: 'PATCH',
          body: op.payload
        });
      } else if (op.type === 'insert_courses' || op.type === 'add_course') {
        const items = Array.isArray(op.payload) ? op.payload : [op.payload];
        const res = await apiRequest('/courses', {
          method: 'POST',
          body: {
            courses: items.map((c) => ({
              title: c.title,
              lecturers: c.lecturers ?? c.lecturer ?? '',
              semester: c.semester ?? null,
              year_of_study: c.year_of_study ?? null
            }))
          }
        });
        const inserted = Array.isArray(res?.courses) ? res.courses : [];
        items.forEach((localItem, idx) => {
          if (localItem?.id && inserted[idx]?.id) {
            idMap.set(String(localItem.id), inserted[idx].id);
          }
        });
      } else if (op.type === 'update_course') {
        const targetId = idMap.get(String(op.payload.id)) || op.payload.id;
        await apiRequest(`/courses/${encodeURIComponent(targetId)}`, {
          method: 'PATCH',
          body: {
            title: op.payload.title,
            lecturers: op.payload.lecturers ?? op.payload.lecturer ?? ''
          }
        });
      } else if (op.type === 'delete_course') {
        const targetId = idMap.get(String(op.payload.id)) || op.payload.id;
        await apiRequest(`/courses/${encodeURIComponent(targetId)}`, {
          method: 'DELETE'
        });
      } else if (op.type === 'create_assignment') {
        const courseId =
          idMap.get(String(op.payload.course_id)) || op.payload.course_id;
        const res = await apiRequest('/assignments', {
          method: 'POST',
          body: {
            course_id: courseId,
            title: op.payload.title,
            due_at: op.payload.due_at,
            priority: op.payload.priority ?? null,
            completed: Boolean(op.payload.completed),
            description: op.payload.description || ''
          }
        });
        if (op.payload.id && res?.assignment?.id) {
          idMap.set(String(op.payload.id), res.assignment.id);
        }
      } else if (op.type === 'update_assignment') {
        const targetId = idMap.get(String(op.payload.id)) || op.payload.id;
        const rest = { ...op.payload };
        delete rest.id;
        if (rest.course_id) {
          rest.course_id = idMap.get(String(rest.course_id)) || rest.course_id;
        }
        await apiRequest(`/assignments/${encodeURIComponent(targetId)}`, {
          method: 'PATCH',
          body: rest
        });
      } else if (op.type === 'complete_assignment') {
        const targetId = idMap.get(String(op.payload.id)) || op.payload.id;
        await apiRequest(`/assignments/${encodeURIComponent(targetId)}`, {
          method: 'PATCH',
          body: {
            completed: true,
            completed_at: op.payload.completed_at
          }
        });
      } else if (op.type === 'delete_assignment') {
        const targetId = idMap.get(String(op.payload.id)) || op.payload.id;
        await apiRequest(`/assignments/${encodeURIComponent(targetId)}`, {
          method: 'DELETE'
        });
      }

      flushed += 1;
    } catch (err) {
      if (isOfflineFallbackError(err)) {
        setSyncQueue(queue.slice(i));
        return { flushed, remaining: queue.length - i };
      }
      // Drop permanently invalid/404 ops so the queue doesn't wedge forever
      console.warn('Skipping failed sync op:', op.type, err.message);
      flushed += 1;
    }
  }

  setSyncQueue([]);
  return { flushed, remaining: 0 };
}
