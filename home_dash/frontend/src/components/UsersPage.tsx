import { FormEvent, useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { SafeUser, UserRole } from '../types';

type UsersPageProps = {
  token: string | null;
};

type RegisterForm = {
  username: string;
  password: string;
  role: UserRole;
};

const initialForm: RegisterForm = {
  username: '',
  password: '',
  role: 'viewer',
};

export function UsersPage({ token }: UsersPageProps): JSX.Element {
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [form, setForm] = useState<RegisterForm>(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      const data = await apiRequest<SafeUser[]>('/auth/users', {}, token);
      setUsers(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao listar usuários.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    setLoading(true);
    void loadUsers();
  }, [loadUsers]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    setSubmitting(true);
    try {
      await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: form.username.trim(),
          password: form.password,
          role: form.role,
        }),
      }, token);

      setForm(initialForm);
      await loadUsers();
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar usuário.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section>
      <h2>Usuários</h2>

      <form className="panel" onSubmit={handleSubmit}>
        <h3>Cadastrar usuário</h3>

        <div className="form-grid">
          <label>
            Usuário
            <input
              required
              minLength={3}
              value={form.username}
              onChange={(event) => setForm((prev) => ({ ...prev, username: event.target.value }))}
              placeholder="novo_usuario"
            />
          </label>

          <label>
            Senha
            <input
              required
              minLength={6}
              type="password"
              value={form.password}
              onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              placeholder="******"
            />
          </label>

          <label>
            Papel
            <select
              value={form.role}
              onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value as UserRole }))}
            >
              <option value="viewer">viewer</option>
              <option value="admin">admin</option>
            </select>
          </label>
        </div>

        <button type="submit" disabled={submitting}>
          {submitting ? 'Salvando...' : 'Cadastrar usuário'}
        </button>
      </form>

      <div className="panel">
        <h3>Usuários cadastrados</h3>

        {loading ? <p>Carregando usuários...</p> : null}

        {!loading && users.length === 0 ? <p>Nenhum usuário encontrado.</p> : null}

        {!loading && users.length > 0 ? (
          <table className="users-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Usuário</th>
                <th>Papel</th>
                <th>Criado em</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.username}</td>
                  <td>{user.role}</td>
                  <td>{user.createdAt ? new Date(user.createdAt).toLocaleString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>

      {error ? <p className="error-text">{error}</p> : null}
    </section>
  );
}
