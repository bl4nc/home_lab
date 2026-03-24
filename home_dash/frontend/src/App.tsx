import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from './api';
import { ApplicationsPage } from './components/ApplicationsPage';
import { DashboardPage } from './components/DashboardPage';
import { LoginPage } from './components/LoginPage';
import { UsersPage } from './components/UsersPage';
import { AuthMode, LoginResponse, SafeUser } from './types';

type Tab = 'dashboard' | 'applications' | 'users';

const TOKEN_STORAGE_KEY = 'homelab_jwt_token';

export default function App(): JSX.Element {
  const [tab, setTab] = useState<Tab>('dashboard');
  const [mode, setMode] = useState<AuthMode | null>(null);
  const [user, setUser] = useState<SafeUser | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem(TOKEN_STORAGE_KEY));
  const [initializing, setInitializing] = useState(true);
  const [loadingLogin, setLoadingLogin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bootstrap = useCallback(async () => {
    setInitializing(true);
    setError(null);

    try {
      const authMode = await apiRequest<AuthMode>('/auth/mode');
      setMode(authMode);

      const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

      if (!authMode.requireAuth) {
        const me = await apiRequest<SafeUser>('/auth/me', {}, storedToken);
        setUser(me);
        setToken(storedToken);
        return;
      }

      if (!storedToken) {
        setUser(null);
        setToken(null);
        return;
      }

      const me = await apiRequest<SafeUser>('/auth/me', {}, storedToken);
      setUser(me);
      setToken(storedToken);
    } catch (err) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setUser(null);
      setToken(null);
      setError(err instanceof Error ? err.message : 'Erro ao inicializar sessão.');
    } finally {
      setInitializing(false);
    }
  }, []);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const mustLogin = useMemo(() => Boolean(mode?.requireAuth) && !user, [mode, user]);
  const canSeeUsersTab = useMemo(() => user?.role === 'admin', [user]);
  const activeTab = useMemo<Tab>(
    () => (tab === 'users' && !canSeeUsersTab ? 'dashboard' : tab),
    [canSeeUsersTab, tab],
  );

  async function handleLogin(username: string, password: string): Promise<void> {
    setLoadingLogin(true);
    setError(null);

    try {
      const response = await apiRequest<LoginResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });

      localStorage.setItem(TOKEN_STORAGE_KEY, response.accessToken);
      setToken(response.accessToken);
      setUser(response.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha no login.');
    } finally {
      setLoadingLogin(false);
    }
  }

  function handleLogout(): void {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);

    if (mode?.requireAuth) {
      setUser(null);
      return;
    }

    void bootstrap();
  }

  if (initializing) {
    return <div className="center">Carregando HomeLab Dashboard...</div>;
  }

  if (mustLogin) {
    return (
      <LoginPage
        host={mode?.host ?? 'desconhecido'}
        loading={loadingLogin}
        error={error}
        onLogin={handleLogin}
      />
    );
  }

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div>
          <h1>HomeLab Dashboard</h1>
          <p>
            {mode?.requireAuth
              ? 'Acesso externo: autenticação JWT ativa'
              : 'Acesso local: autenticação bypass ativa'}
          </p>
        </div>

        <div className="user-box">
          <span>
            {user ? `${user.username} (${user.role})` : 'sem usuário'}
          </span>
          <button onClick={handleLogout}>Sair</button>
        </div>
      </header>

      <nav className="tabs">
        <button className={activeTab === 'dashboard' ? 'active' : ''} onClick={() => setTab('dashboard')}>
          Dashboard
        </button>
        <button className={activeTab === 'applications' ? 'active' : ''} onClick={() => setTab('applications')}>
          Aplicações
        </button>
        {canSeeUsersTab ? (
          <button className={activeTab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>
            Usuários
          </button>
        ) : null}
      </nav>

      <main className="content">
        {activeTab === 'dashboard' ? <DashboardPage token={token} /> : null}
        {activeTab === 'applications' ? <ApplicationsPage token={token} userRole={user?.role ?? null} /> : null}
        {activeTab === 'users' ? <UsersPage token={token} /> : null}

        {error ? <p className="error-text">{error}</p> : null}
      </main>
    </div>
  );
}
