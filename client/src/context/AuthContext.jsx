import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState
} from 'react';
import { apiRequest, isOfflineFallbackError } from '../lib/api.js';
import {
  OFFLINE_USER,
  getLocalProfile,
  getLocalSessionMeta,
  getOfflineModePref,
  saveLocalProfile,
  saveLocalSessionMeta,
  setOfflineModePref,
  toUiUser
} from '../lib/localstore.js';
import { flushSyncQueue } from '../lib/repository.js';

const AuthContext = createContext(null);

function buildOfflineUser() {
  const localProfile = getLocalProfile();
  const localSessionMeta = getLocalSessionMeta();
  return {
    ...OFFLINE_USER,
    email: localProfile.email || OFFLINE_USER.email,
    user_metadata: {
      ...OFFLINE_USER.user_metadata,
      name: localProfile.name || OFFLINE_USER.user_metadata.name,
      avatar_url: localProfile.avatar_url || '',
      current_year:
        localSessionMeta.current_year || OFFLINE_USER.user_metadata.current_year,
      current_semester:
        localSessionMeta.current_semester ||
        OFFLINE_USER.user_metadata.current_semester
    }
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [apiAvailable, setApiAvailable] = useState(true);
  const [offlineMode, setOfflineMode] = useState(() => getOfflineModePref());

  const applyServerUser = useCallback((profile) => {
    if (!profile) {
      setUser(null);
      return null;
    }

    saveLocalProfile({
      id: profile.id,
      name: profile.name || '',
      email: profile.email || '',
      avatar_url: profile.avatar_url || ''
    });

    if (profile.year_of_study || profile.current_semester) {
      saveLocalSessionMeta({
        current_year: profile.year_of_study || '100',
        current_semester: profile.current_semester || 'First'
      });
    }

    const uiUser = toUiUser(profile);
    setUser(uiUser);
    return uiUser;
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiRequest('/auth/session');
      if (res?.database === 'unconfigured') {
        setApiAvailable(false);
        setUser(null);
        return null;
      }
      setApiAvailable(true);
      const nextUser = applyServerUser(res?.user || null);
      if (nextUser) {
        await flushSyncQueue();
      }
      return nextUser;
    } catch (err) {
      if (isOfflineFallbackError(err)) {
        setApiAvailable(false);
      }
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [applyServerUser]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await apiRequest('/auth/session');
        if (!active) return;
        if (res?.database === 'unconfigured') {
          setApiAvailable(false);
          setUser(null);
          return;
        }
        setApiAvailable(true);
        const nextUser = applyServerUser(res?.user || null);
        if (nextUser) {
          await flushSyncQueue();
        }
      } catch (err) {
        if (!active) return;
        if (isOfflineFallbackError(err)) {
          setApiAvailable(false);
        }
        setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [applyServerUser]);

  const enterOfflineMode = useCallback(() => {
    setOfflineModePref(true);
    setOfflineMode(true);
    setUser(buildOfflineUser());
  }, []);

  const exitOfflineMode = useCallback(() => {
    setOfflineModePref(false);
    setOfflineMode(false);
    setUser(null);
  }, []);

  const signUp = useCallback(
    async ({ name, email, password }) => {
      const res = await apiRequest('/auth/signup', {
        method: 'POST',
        body: { name, email, password }
      });
      setApiAvailable(true);
      setOfflineModePref(false);
      setOfflineMode(false);
      const nextUser = applyServerUser(res?.user);
      await flushSyncQueue();
      return nextUser;
    },
    [applyServerUser]
  );

  const signIn = useCallback(
    async ({ email, password }) => {
      const res = await apiRequest('/auth/signin', {
        method: 'POST',
        body: { email, password }
      });
      setApiAvailable(true);
      setOfflineModePref(false);
      setOfflineMode(false);
      const nextUser = applyServerUser(res?.user);
      await flushSyncQueue();
      return nextUser;
    },
    [applyServerUser]
  );

  const signOut = useCallback(async () => {
    setOfflineModePref(false);
    setOfflineMode(false);
    try {
      await apiRequest('/auth/signout', { method: 'POST' });
    } catch (err) {
      console.warn('Sign out request failed, clearing local session:', err.message);
    } finally {
      setUser(null);
    }
  }, []);

  const updateUserLocally = useCallback((partial) => {
    setUser((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        ...partial,
        user_metadata: {
          ...(prev.user_metadata || {}),
          ...(partial.name !== undefined ? { name: partial.name } : {}),
          ...(partial.avatar_url !== undefined
            ? { avatar_url: partial.avatar_url }
            : {}),
          ...(partial.year_of_study !== undefined
            ? { current_year: partial.year_of_study }
            : {}),
          ...(partial.current_semester !== undefined
            ? { current_semester: partial.current_semester }
            : {})
        }
      };
    });
  }, []);

  const activeUser = offlineMode ? buildOfflineUser() : user;

  return (
    <AuthContext.Provider
      value={{
        session: activeUser ? { user: activeUser } : null,
        user: activeUser,
        loading,
        apiAvailable,
        offlineMode,
        setOfflineMode: (next) => {
          if (next) {
            enterOfflineMode();
          } else {
            exitOfflineMode();
            refreshSession();
          }
        },
        enterOfflineMode,
        exitOfflineMode,
        signUp,
        signIn,
        signOut,
        refreshSession,
        updateUserLocally
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
