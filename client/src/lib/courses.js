import { supabase } from './supabase';

export async function fetchUserCourses(userId) {
  if (!userId) return { data: [], error: null };

  const { data, error } = await supabase
    .from('courses')
    .select('id, user_id, title, semester, year_of_study, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Failed to fetch courses:', error.message);
    return { data: [], error };
  }

  return { data: Array.isArray(data) ? data : [], error: null };
}