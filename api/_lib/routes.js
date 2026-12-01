import crypto from 'node:crypto';
import { getDatabaseUrl, getPool, query } from './db.js';
import {
  buildClearSessionCookie,
  buildSessionCookie,
  extractAuthToken,
  hashCode,
  hashPassword,
  sanitizeProfile,
  signToken,
  verifyPassword,
  verifyToken
} from './auth.js';
import { isUuid, isValidEmail, parseJsonBody, sendError, sendJson } from './http.js';

const VALID_PRIORITIES = new Set(['high', 'medium', 'low']);

async function getAuthenticatedUser(req) {
  const token = extractAuthToken(req);
  if (!token) return null;

  const claims = verifyToken(token);
  if (!claims?.sub || claims.purpose !== 'session') return null;

  const { rows } = await query(
    `select id, name, email, avatar_url, year_of_study, current_semester, created_at, updated_at
     from public.profiles
     where id = $1`,
    [claims.sub]
  );

  return rows[0] ? sanitizeProfile(rows[0]) : null;
}

async function requireUser(req, res) {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    sendError(res, 401, 'Authentication required.', 'UNAUTHORIZED');
    return null;
  }
  return user;
}

async function sendPasswordResetEmail(email, code) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.info(`[Ontimely] Password reset code for ${email}: ${code}`);
    return false;
  }

  const from = process.env.MAIL_FROM || 'Ontimely <onboarding@resend.dev>';
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: 'Your Ontimely password reset code',
      text: `Your 4-digit Ontimely password reset code is: ${code}\n\nThis code expires in 15 minutes.`
    })
  });

  if (!response.ok) {
    const body = await response.text();
    console.error('Resend email failed:', response.status, body);
  }
  return response.ok;
}

function validatePassword(password) {
  if (typeof password !== 'string') return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(password)) return 'Password must include 1 uppercase letter.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must include 1 symbol.';
  return null;
}

async function handleHealth(_req, res) {
  const dbUrl = getDatabaseUrl();
  if (!dbUrl) {
    return sendJson(res, 200, {
      ok: true,
      database: 'unconfigured',
      message: 'Set DATABASE_URL to enable PostgreSQL persistence.'
    });
  }

  try {
    await getPool().query('select 1');
    return sendJson(res, 200, { ok: true, database: 'connected' });
  } catch (err) {
    return sendJson(res, 503, {
      ok: false,
      database: 'error',
      error: err.message
    });
  }
}

async function handleSignUp(req, res) {
  const body = await parseJsonBody(req);
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body.password || '';

  if (!name || !email || !password) {
    return sendError(res, 400, 'Name, email, and password are required.');
  }
  if (!isValidEmail(email)) {
    return sendError(res, 400, 'Please enter a valid email address.');
  }
  const passwordError = validatePassword(password);
  if (passwordError) {
    return sendError(res, 400, passwordError);
  }

  const existing = await query(
    `select id from public.profiles where lower(email) = lower($1)`,
    [email]
  );
  if (existing.rows.length > 0) {
    return sendError(res, 409, 'An account with this email already exists.');
  }

  const passwordHash = hashPassword(password);
  const { rows } = await query(
    `insert into public.profiles (name, email, password_hash)
     values ($1, $2, $3)
     returning id, name, email, avatar_url, year_of_study, current_semester, created_at, updated_at`,
    [name, email, passwordHash]
  );

  const user = sanitizeProfile(rows[0]);
  const token = signToken({ sub: user.id, purpose: 'session' });

  return sendJson(
    res,
    201,
    { user, token },
    { 'Set-Cookie': buildSessionCookie(token, req) }
  );
}

async function handleSignIn(req, res) {
  const body = await parseJsonBody(req);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body.password || '';

  if (!email || !password) {
    return sendError(res, 400, 'Email and password are required.');
  }

  const { rows } = await query(
    `select id, name, email, password_hash, avatar_url, year_of_study, current_semester, created_at, updated_at
     from public.profiles
     where lower(email) = lower($1)`,
    [email]
  );

  const row = rows[0];
  if (!row || !verifyPassword(password, row.password_hash)) {
    return sendError(res, 401, 'Invalid email or password.');
  }

  const user = sanitizeProfile(row);
  const token = signToken({ sub: user.id, purpose: 'session' });

  return sendJson(
    res,
    200,
    { user, token },
    { 'Set-Cookie': buildSessionCookie(token, req) }
  );
}

async function handleSignOut(req, res) {
  return sendJson(
    res,
    200,
    { ok: true },
    { 'Set-Cookie': buildClearSessionCookie(req) }
  );
}

async function handleGetSession(req, res) {
  if (!getDatabaseUrl()) {
    return sendJson(res, 200, { user: null, database: 'unconfigured' });
  }
  const user = await getAuthenticatedUser(req);
  return sendJson(res, 200, { user });
}

async function handleForgotPassword(req, res) {
  const body = await parseJsonBody(req);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

  if (!isValidEmail(email)) {
    return sendError(res, 400, 'Please enter a valid email address.');
  }

  const { rows } = await query(
    `select id from public.profiles where lower(email) = lower($1)`,
    [email]
  );

  let devCode;
  if (rows[0]) {
    const code = String(crypto.randomInt(1000, 10000));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    await query(
      `update public.profiles
       set reset_code_hash = $1, reset_code_expires_at = $2, updated_at = now()
       where id = $3`,
      [hashCode(code), expiresAt, rows[0].id]
    );

    const emailed = await sendPasswordResetEmail(email, code);
    if (!emailed && process.env.NODE_ENV !== 'production') {
      devCode = code;
    }
  }

  return sendJson(res, 200, {
    ok: true,
    message: `If an account exists for ${email}, a reset code has been sent.`,
    ...(devCode ? { devCode } : {})
  });
}

async function handleVerifyCode(req, res) {
  const body = await parseJsonBody(req);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const code = typeof body.code === 'string' ? body.code.trim() : '';

  if (!isValidEmail(email) || !/^\d{4}$/.test(code)) {
    return sendError(res, 400, 'Valid email and 4-digit code are required.');
  }

  const { rows } = await query(
    `select id, reset_code_hash, reset_code_expires_at
     from public.profiles
     where lower(email) = lower($1)`,
    [email]
  );

  const row = rows[0];
  if (
    !row ||
    !row.reset_code_hash ||
    !row.reset_code_expires_at ||
    new Date(row.reset_code_expires_at).getTime() < Date.now() ||
    row.reset_code_hash !== hashCode(code)
  ) {
    return sendError(res, 400, 'Invalid or expired verification code.');
  }

  const resetToken = signToken({ sub: row.id, purpose: 'password-reset' }, 900);
  return sendJson(res, 200, { ok: true, resetToken });
}

async function handleResetPassword(req, res) {
  const body = await parseJsonBody(req);
  const password = body.password || '';
  const resetToken = body.resetToken || '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const code = typeof body.code === 'string' ? body.code.trim() : '';

  const passwordError = validatePassword(password);
  if (passwordError) {
    return sendError(res, 400, passwordError);
  }

  let userId = null;

  if (resetToken) {
    const claims = verifyToken(resetToken);
    if (claims?.sub && claims.purpose === 'password-reset') {
      userId = claims.sub;
    }
  } else if (email && code) {
    const { rows } = await query(
      `select id, reset_code_hash, reset_code_expires_at
       from public.profiles
       where lower(email) = lower($1)`,
      [email]
    );
    const row = rows[0];
    if (
      row &&
      row.reset_code_hash === hashCode(code) &&
      row.reset_code_expires_at &&
      new Date(row.reset_code_expires_at).getTime() >= Date.now()
    ) {
      userId = row.id;
    }
  }

  if (!userId) {
    return sendError(res, 400, 'Invalid or expired password reset session.');
  }

  await query(
    `update public.profiles
     set password_hash = $1,
         reset_code_hash = null,
         reset_code_expires_at = null,
         updated_at = now()
     where id = $2`,
    [hashPassword(password), userId]
  );

  return sendJson(res, 200, { ok: true });
}

async function handleGetProfile(req, res) {
  const user = await requireUser(req, res);
  if (!user) return;
  return sendJson(res, 200, { profile: user });
}

async function handleUpdateProfile(req, res) {
  const user = await requireUser(req, res);
  if (!user) return;

  const body = await parseJsonBody(req);
  const updates = [];
  const values = [];

  if (typeof body.name === 'string') {
    values.push(body.name.trim());
    updates.push(`name = $${values.length}`);
  }
  if (typeof body.avatar_url === 'string') {
    values.push(body.avatar_url);
    updates.push(`avatar_url = $${values.length}`);
  }
  if (body.year_of_study !== undefined) {
    values.push(body.year_of_study ? String(body.year_of_study) : null);
    updates.push(`year_of_study = $${values.length}`);
  }
  if (body.current_semester !== undefined) {
    values.push(body.current_semester ? String(body.current_semester) : null);
    updates.push(`current_semester = $${values.length}`);
  }

  if (updates.length === 0) {
    return sendJson(res, 200, { profile: user });
  }

  values.push(user.id);
  const { rows } = await query(
    `update public.profiles
     set ${updates.join(', ')}, updated_at = now()
     where id = $${values.length}
     returning id, name, email, avatar_url, year_of_study, current_semester, created_at, updated_at`,
    values
  );

  return sendJson(res, 200, { profile: sanitizeProfile(rows[0]) });
}

async function handleGetCourses(req, res) {
  const user = await requireUser(req, res);
  if (!user) return;

  const { rows } = await query(
    `select id, user_id, title, lecturers, semester, year_of_study, created_at
     from public.courses
     where user_id = $1
     order by created_at asc`,
    [user.id]
  );

  return sendJson(res, 200, { courses: rows });
}

async function handleCreateCourses(req, res) {
  const user = await requireUser(req, res);
  if (!user) return;

  const body = await parseJsonBody(req);
  const items = Array.isArray(body.courses) ? body.courses : [body];

  if (items.length === 0) {
    return sendJson(res, 201, { courses: [] });
  }

  const created = [];
  for (const item of items) {
    const title = typeof item?.title === 'string' ? item.title.trim() : '';
    if (!title) {
      return sendError(res, 400, 'Course title is required.');
    }
    const lecturers =
      typeof (item.lecturers ?? item.lecturer) === 'string'
        ? (item.lecturers ?? item.lecturer).trim() || null
        : null;
    const semester = item.semester ? String(item.semester) : user.current_semester || null;
    const yearOfStudy = item.year_of_study
      ? String(item.year_of_study)
      : user.year_of_study || null;

    const { rows } = await query(
      `insert into public.courses (user_id, title, lecturers, semester, year_of_study)
       values ($1, $2, $3, $4, $5)
       returning id, user_id, title, lecturers, semester, year_of_study, created_at`,
      [user.id, title, lecturers, semester, yearOfStudy]
    );
    created.push(rows[0]);
  }

  if (Array.isArray(body.courses)) {
    return sendJson(res, 201, { courses: created });
  }
  return sendJson(res, 201, { course: created[0] });
}

async function handleUpdateCourse(req, res, courseId) {
  const user = await requireUser(req, res);
  if (!user) return;

  if (!isUuid(courseId)) {
    return sendError(res, 400, 'Invalid course ID.');
  }

  const body = await parseJsonBody(req);
  const updates = [];
  const values = [];

  if (typeof body.title === 'string') {
    const trimmed = body.title.trim();
    if (!trimmed) return sendError(res, 400, 'Course title cannot be empty.');
    values.push(trimmed);
    updates.push(`title = $${values.length}`);
  }
  if (body.lecturers !== undefined || body.lecturer !== undefined) {
    const nextLecturers = String(body.lecturers ?? body.lecturer ?? '').trim();
    values.push(nextLecturers || null);
    updates.push(`lecturers = $${values.length}`);
  }
  if (body.semester !== undefined) {
    values.push(body.semester ? String(body.semester) : null);
    updates.push(`semester = $${values.length}`);
  }
  if (body.year_of_study !== undefined) {
    values.push(body.year_of_study ? String(body.year_of_study) : null);
    updates.push(`year_of_study = $${values.length}`);
  }

  if (updates.length === 0) {
    return sendError(res, 400, 'No valid course fields to update.');
  }

  values.push(courseId, user.id);
  const { rows } = await query(
    `update public.courses
     set ${updates.join(', ')}
     where id = $${values.length - 1} and user_id = $${values.length}
     returning id, user_id, title, lecturers, semester, year_of_study, created_at`,
    values
  );

  if (!rows[0]) {
    return sendError(res, 404, 'Course not found.');
  }
  return sendJson(res, 200, { course: rows[0] });
}

async function handleDeleteCourse(req, res, courseId) {
  const user = await requireUser(req, res);
  if (!user) return;

  if (!isUuid(courseId)) {
    return sendError(res, 400, 'Invalid course ID.');
  }

  const { rowCount } = await query(
    `delete from public.courses where id = $1 and user_id = $2`,
    [courseId, user.id]
  );

  if (rowCount === 0) {
    return sendError(res, 404, 'Course not found.');
  }
  return sendJson(res, 200, { ok: true, id: courseId });
}

async function handleGetAssignments(req, res) {
  const user = await requireUser(req, res);
  if (!user) return;

  const { rows } = await query(
    `select id, user_id, course_id, title, due_at, completed, completed_at, priority, description, created_at, updated_at
     from public.assignments
     where user_id = $1
     order by due_at asc`,
    [user.id]
  );

  return sendJson(res, 200, { assignments: rows });
}

async function handleCreateAssignment(req, res) {
  const user = await requireUser(req, res);
  if (!user) return;

  const body = await parseJsonBody(req);
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const courseId = body.course_id;
  const dueAt = body.due_at;
  const priority = body.priority ? String(body.priority).toLowerCase() : null;
  const description =
    typeof body.description === 'string' ? body.description.trim().slice(0, 500) : '';
  const completed = Boolean(body.completed);
  const completedAt = completed ? body.completed_at || new Date().toISOString() : null;

  if (!title) {
    return sendError(res, 400, 'Assignment title is required.');
  }
  if (!isUuid(courseId)) {
    return sendError(res, 400, 'Valid course_id is required.');
  }
  if (!dueAt || Number.isNaN(new Date(dueAt).getTime())) {
    return sendError(res, 400, 'Valid due_at timestamp is required.');
  }
  if (priority !== null && !VALID_PRIORITIES.has(priority)) {
    return sendError(res, 400, 'Priority must be high, medium, or low.');
  }

  const courseCheck = await query(
    `select id from public.courses where id = $1 and user_id = $2`,
    [courseId, user.id]
  );
  if (courseCheck.rows.length === 0) {
    return sendError(res, 404, 'Course not found.');
  }

  const { rows } = await query(
    `insert into public.assignments (user_id, course_id, title, due_at, completed, completed_at, priority, description)
     values ($1, $2, $3, $4, $5, $6, $7, $8)
     returning id, user_id, course_id, title, due_at, completed, completed_at, priority, description, created_at, updated_at`,
    [user.id, courseId, title, dueAt, completed, completedAt, priority, description]
  );

  return sendJson(res, 201, { assignment: rows[0] });
}

async function handleUpdateAssignment(req, res, assignmentId) {
  const user = await requireUser(req, res);
  if (!user) return;

  if (!isUuid(assignmentId)) {
    return sendError(res, 400, 'Invalid assignment ID.');
  }

  const body = await parseJsonBody(req);
  const updates = [];
  const values = [];

  if (body.course_id !== undefined) {
    if (!isUuid(body.course_id)) {
      return sendError(res, 400, 'Invalid course_id.');
    }
    const courseCheck = await query(
      `select id from public.courses where id = $1 and user_id = $2`,
      [body.course_id, user.id]
    );
    if (courseCheck.rows.length === 0) {
      return sendError(res, 404, 'Target course not found.');
    }
    values.push(body.course_id);
    updates.push(`course_id = $${values.length}`);
  }

  if (typeof body.title === 'string') {
    const trimmed = body.title.trim();
    if (!trimmed) return sendError(res, 400, 'Assignment title cannot be empty.');
    values.push(trimmed);
    updates.push(`title = $${values.length}`);
  }

  if (body.due_at !== undefined) {
    if (Number.isNaN(new Date(body.due_at).getTime())) {
      return sendError(res, 400, 'Invalid due_at timestamp.');
    }
    values.push(body.due_at);
    updates.push(`due_at = $${values.length}`);
  }

  if (body.priority !== undefined) {
    const nextPriority = body.priority ? String(body.priority).toLowerCase() : null;
    if (nextPriority !== null && !VALID_PRIORITIES.has(nextPriority)) {
      return sendError(res, 400, 'Priority must be high, medium, or low.');
    }
    values.push(nextPriority);
    updates.push(`priority = $${values.length}`);
  }

  if (body.description !== undefined) {
    const desc =
      typeof body.description === 'string' ? body.description.trim().slice(0, 500) : '';
    values.push(desc);
    updates.push(`description = $${values.length}`);
  }

  if (body.completed !== undefined) {
    const isCompleted = Boolean(body.completed);
    values.push(isCompleted);
    updates.push(`completed = $${values.length}`);

    const nextCompletedAt = isCompleted
      ? body.completed_at || new Date().toISOString()
      : null;
    values.push(nextCompletedAt);
    updates.push(`completed_at = $${values.length}`);
  }

  if (updates.length === 0) {
    return sendError(res, 400, 'No valid assignment fields to update.');
  }

  values.push(assignmentId, user.id);
  const { rows } = await query(
    `update public.assignments
     set ${updates.join(', ')}, updated_at = now()
     where id = $${values.length - 1} and user_id = $${values.length}
     returning id, user_id, course_id, title, due_at, completed, completed_at, priority, description, created_at, updated_at`,
    values
  );

  if (!rows[0]) {
    return sendError(res, 404, 'Assignment not found.');
  }
  return sendJson(res, 200, { assignment: rows[0] });
}

async function handleDeleteAssignment(req, res, assignmentId) {
  const user = await requireUser(req, res);
  if (!user) return;

  if (!isUuid(assignmentId)) {
    return sendError(res, 400, 'Invalid assignment ID.');
  }

  const { rowCount } = await query(
    `delete from public.assignments where id = $1 and user_id = $2`,
    [assignmentId, user.id]
  );

  if (rowCount === 0) {
    return sendError(res, 404, 'Assignment not found.');
  }
  return sendJson(res, 200, { ok: true, id: assignmentId });
}

export async function routeRequest(req, res, routePath) {
  const method = (req.method || 'GET').toUpperCase();

  try {
    if (method === 'GET' && routePath === '/health') {
      return await handleHealth(req, res);
    }
    if (method === 'POST' && routePath === '/auth/signup') {
      return await handleSignUp(req, res);
    }
    if (method === 'POST' && routePath === '/auth/signin') {
      return await handleSignIn(req, res);
    }
    if (method === 'POST' && routePath === '/auth/signout') {
      return await handleSignOut(req, res);
    }
    if (method === 'GET' && routePath === '/auth/session') {
      return await handleGetSession(req, res);
    }
    if (method === 'POST' && routePath === '/auth/forgot-password') {
      return await handleForgotPassword(req, res);
    }
    if (method === 'POST' && routePath === '/auth/verify-code') {
      return await handleVerifyCode(req, res);
    }
    if (method === 'POST' && routePath === '/auth/reset-password') {
      return await handleResetPassword(req, res);
    }
    if (method === 'GET' && routePath === '/profile') {
      return await handleGetProfile(req, res);
    }
    if (method === 'PATCH' && routePath === '/profile') {
      return await handleUpdateProfile(req, res);
    }
    if (method === 'GET' && routePath === '/courses') {
      return await handleGetCourses(req, res);
    }
    if (method === 'POST' && routePath === '/courses') {
      return await handleCreateCourses(req, res);
    }

    const courseMatch = routePath.match(/^\/courses\/([^/]+)$/);
    if (courseMatch) {
      if (method === 'PATCH') return await handleUpdateCourse(req, res, courseMatch[1]);
      if (method === 'DELETE') return await handleDeleteCourse(req, res, courseMatch[1]);
    }

    if (method === 'GET' && routePath === '/assignments') {
      return await handleGetAssignments(req, res);
    }
    if (method === 'POST' && routePath === '/assignments') {
      return await handleCreateAssignment(req, res);
    }

    const assignmentMatch = routePath.match(/^\/assignments\/([^/]+)$/);
    if (assignmentMatch) {
      if (method === 'PATCH') {
        return await handleUpdateAssignment(req, res, assignmentMatch[1]);
      }
      if (method === 'DELETE') {
        return await handleDeleteAssignment(req, res, assignmentMatch[1]);
      }
    }

    return sendError(res, 404, `Route not found: ${method} ${routePath}`);
  } catch (err) {
    console.error(`[API Error] ${method} ${routePath}:`, err);
    const status = err.statusCode || 500;
    const message =
      status >= 500 && process.env.NODE_ENV === 'production' && !err.code
        ? 'Internal server error.'
        : err.message || 'Internal server error.';
    return sendError(res, status, message, err.code);
  }
}
