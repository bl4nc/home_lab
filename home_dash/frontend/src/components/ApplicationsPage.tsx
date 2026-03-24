import { FormEvent, useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { HomelabApplication, UserRole } from '../types';

type ApplicationsPageProps = {
  token: string | null;
  userRole: UserRole | null;
};

type ApplicationFormState = {
  name: string;
  iconUrl: string;
  localUrl: string;
  externalUrl: string;
  description: string;
};

const initialFormState: ApplicationFormState = {
  name: '',
  iconUrl: '',
  localUrl: '',
  externalUrl: '',
  description: '',
};

function appToFormState(app: HomelabApplication): ApplicationFormState {
  return {
    name: app.name ?? '',
    iconUrl: app.iconUrl ?? '',
    localUrl: app.localUrl ?? '',
    externalUrl: app.externalUrl ?? '',
    description: app.description ?? '',
  };
}

function toTrimmedOrNull(value: string): string | null {
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

export function ApplicationsPage({ token, userRole }: ApplicationsPageProps): JSX.Element {
  const [apps, setApps] = useState<HomelabApplication[]>([]);
  const [createForm, setCreateForm] = useState<ApplicationFormState>(initialFormState);
  const [editForm, setEditForm] = useState<ApplicationFormState>(initialFormState);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submittingCreate, setSubmittingCreate] = useState(false);
  const [submittingEditId, setSubmittingEditId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canManageApps = userRole === 'admin';

  const loadApps = useCallback(async () => {
    try {
      const data = await apiRequest<HomelabApplication[]>('/applications', {}, token);
      setApps(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao buscar aplicações.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    setLoading(true);
    void loadApps();
  }, [loadApps]);

  async function handleCreateSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    if (!canManageApps) {
      return;
    }

    const name = createForm.name.trim();
    if (name.length < 2) {
      setError('Informe um nome com pelo menos 2 caracteres.');
      return;
    }

    const payload: Record<string, string> = {
      name,
    };

    const iconUrl = toTrimmedOrNull(createForm.iconUrl);
    const localUrl = toTrimmedOrNull(createForm.localUrl);
    const externalUrl = toTrimmedOrNull(createForm.externalUrl);
    const description = toTrimmedOrNull(createForm.description);

    if (iconUrl) {
      payload.iconUrl = iconUrl;
    }
    if (localUrl) {
      payload.localUrl = localUrl;
    }
    if (externalUrl) {
      payload.externalUrl = externalUrl;
    }
    if (description) {
      payload.description = description;
    }

    setSubmittingCreate(true);
    try {
      await apiRequest('/applications', {
        method: 'POST',
        body: JSON.stringify(payload),
      }, token);

      setCreateForm(initialFormState);
      await loadApps();
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar aplicação.');
    } finally {
      setSubmittingCreate(false);
    }
  }

  function startEditing(app: HomelabApplication): void {
    if (!canManageApps) {
      return;
    }

    setEditForm(appToFormState(app));
    setEditingId(app.id);
    setError(null);
  }

  function cancelEditing(): void {
    setEditForm(initialFormState);
    setEditingId(null);
  }

  async function handleUpdateSubmit(event: FormEvent<HTMLFormElement>, appId: number): Promise<void> {
    event.preventDefault();

    if (!canManageApps || editingId !== appId) {
      return;
    }

    const name = editForm.name.trim();
    if (name.length < 2) {
      setError('Informe um nome com pelo menos 2 caracteres.');
      return;
    }

    const payload: Record<string, string | null> = {
      name,
      iconUrl: toTrimmedOrNull(editForm.iconUrl),
      localUrl: toTrimmedOrNull(editForm.localUrl),
      externalUrl: toTrimmedOrNull(editForm.externalUrl),
      description: toTrimmedOrNull(editForm.description),
    };

    setSubmittingEditId(appId);
    try {
      await apiRequest(`/applications/${appId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }, token);

      cancelEditing();
      await loadApps();
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar aplicação.');
    } finally {
      setSubmittingEditId(null);
    }
  }

  async function handleDelete(id: number): Promise<void> {
    if (!canManageApps) {
      return;
    }

    const shouldDelete = window.confirm('Deseja remover essa aplicação?');
    if (!shouldDelete) {
      return;
    }

    setDeletingId(id);
    try {
      await apiRequest(`/applications/${id}`, { method: 'DELETE' }, token);
      if (editingId === id) {
        cancelEditing();
      }
      await loadApps();
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover aplicação.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="apps-page">
      <div className="panel apps-header-panel">
        <div>
          <h2>Aplicações</h2>
          <p className="muted">
            {apps.length} {apps.length === 1 ? 'app cadastrada' : 'apps cadastradas'}.
          </p>
        </div>
        <span className={`apps-role-tag ${canManageApps ? 'admin' : 'viewer'}`}>
          {canManageApps ? 'Modo admin' : 'Modo viewer (somente leitura)'}
        </span>
      </div>

      {canManageApps ? (
        <form className="panel app-form-panel" onSubmit={handleCreateSubmit}>
          <h3>Novo app</h3>

          <div className="form-grid app-form-grid">
            <label>
              Nome
              <input
                required
                minLength={2}
                value={createForm.name}
                onChange={(event) => setCreateForm((prev) => ({ ...prev, name: event.target.value }))}
                placeholder="Portainer"
              />
            </label>

            <label>
              URL do ícone
              <input
                value={createForm.iconUrl}
                onChange={(event) => setCreateForm((prev) => ({ ...prev, iconUrl: event.target.value }))}
                placeholder="https://..."
              />
            </label>

            <label>
              Link local
              <input
                value={createForm.localUrl}
                onChange={(event) => setCreateForm((prev) => ({ ...prev, localUrl: event.target.value }))}
                placeholder="http://192.168.0.10:9000"
              />
            </label>

            <label>
              Link externo
              <input
                value={createForm.externalUrl}
                onChange={(event) => setCreateForm((prev) => ({ ...prev, externalUrl: event.target.value }))}
                placeholder="https://portainer.seudominio.com"
              />
            </label>
          </div>

          <label>
            Descrição
            <textarea
              value={createForm.description}
              onChange={(event) => setCreateForm((prev) => ({ ...prev, description: event.target.value }))}
              rows={2}
              placeholder="Gerenciamento de containers"
            />
          </label>

          <div className="app-actions-row">
            <button type="submit" className="primary" disabled={submittingCreate}>
              {submittingCreate ? 'Salvando...' : 'Cadastrar aplicação'}
            </button>
          </div>
        </form>
      ) : (
        <div className="panel apps-readonly">
          <p>Seu perfil é viewer. Você pode visualizar aplicações e dashboard, sem permissão para alterar dados.</p>
        </div>
      )}

      <div className="apps-list">
        {loading ? <p>Carregando aplicações...</p> : null}

        {!loading && apps.length === 0 ? <p>Nenhuma aplicação cadastrada.</p> : null}

        {apps.map((app) => (
          <article key={app.id} className={`app-card ${editingId === app.id ? 'app-card-editing' : ''}`}>
            <div className="app-card-head">
              <div className="app-header">
                <div className="app-icon">
                  {app.iconUrl ? (
                    <img src={app.iconUrl} alt={`Ícone ${app.name}`} />
                  ) : (
                    <span>{app.name.slice(0, 1).toUpperCase()}</span>
                  )}
                </div>

                <div>
                  <h3>{app.name}</h3>
                  <small>ID #{app.id}</small>
                </div>
              </div>

              {canManageApps && editingId !== app.id ? (
                <div className="app-management-buttons">
                  <button type="button" className="ghost" onClick={() => startEditing(app)}>
                    Editar
                  </button>
                  <button
                    type="button"
                    className="danger"
                    disabled={deletingId === app.id}
                    onClick={() => void handleDelete(app.id)}
                  >
                    {deletingId === app.id ? 'Removendo...' : 'Remover'}
                  </button>
                </div>
              ) : null}
            </div>

            {editingId === app.id && canManageApps ? (
              <form className="app-edit-form" onSubmit={(event) => void handleUpdateSubmit(event, app.id)}>
                <div className="form-grid app-form-grid">
                  <label>
                    Nome
                    <input
                      required
                      minLength={2}
                      value={editForm.name}
                      onChange={(event) => setEditForm((prev) => ({ ...prev, name: event.target.value }))}
                    />
                  </label>

                  <label>
                    URL do ícone
                    <input
                      value={editForm.iconUrl}
                      onChange={(event) => setEditForm((prev) => ({ ...prev, iconUrl: event.target.value }))}
                    />
                  </label>

                  <label>
                    Link local
                    <input
                      value={editForm.localUrl}
                      onChange={(event) => setEditForm((prev) => ({ ...prev, localUrl: event.target.value }))}
                    />
                  </label>

                  <label>
                    Link externo
                    <input
                      value={editForm.externalUrl}
                      onChange={(event) => setEditForm((prev) => ({ ...prev, externalUrl: event.target.value }))}
                    />
                  </label>
                </div>

                <label>
                  Descrição
                  <textarea
                    rows={2}
                    value={editForm.description}
                    onChange={(event) => setEditForm((prev) => ({ ...prev, description: event.target.value }))}
                  />
                </label>

                <div className="app-actions-row">
                  <button type="submit" className="primary" disabled={submittingEditId === app.id}>
                    {submittingEditId === app.id ? 'Atualizando...' : 'Salvar alterações'}
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    disabled={submittingEditId === app.id}
                    onClick={cancelEditing}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <div className="app-card-body">
                <p>{app.description || 'Sem descrição.'}</p>
                <div className="links-row">
                  {app.localUrl ? (
                    <a href={app.localUrl} target="_blank" rel="noreferrer">Link local</a>
                  ) : null}
                  {app.externalUrl ? (
                    <a href={app.externalUrl} target="_blank" rel="noreferrer">Link externo</a>
                  ) : null}
                  {!app.localUrl && !app.externalUrl ? <span className="muted">Sem links configurados.</span> : null}
                </div>
                <small className="muted">
                  Atualizado em {new Date(app.updatedAt).toLocaleString()}
                </small>
              </div>
            )}
          </article>
        ))}
      </div>

      {error ? <p className="error-text">{error}</p> : null}
    </section>
  );
}
