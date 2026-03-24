import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api';
import { DashboardOverview } from '../types';

type DashboardPageProps = {
  token: string | null;
};

type HistoryPoint = {
  timestampMs: number;
  cpuPercent: number;
  memoryPercent: number;
  temperatureCelsius: number | null;
  runningPercent: number;
  sleepingPercent: number;
  blockedPercent: number;
};

type LineSeries = {
  key: string;
  label: string;
  color: string;
  fillColor?: string;
  values: number[];
  currentLabel: string;
};

type LineChartProps = {
  series: LineSeries[];
  min?: number;
  max?: number;
};

const POLL_INTERVAL_MS = 2000;
const HISTORY_LIMIT = 120;
const CHART_WIDTH = 760;
const CHART_HEIGHT = 180;
const CHART_PADDING = 12;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function safePercent(part: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return clamp((part / total) * 100, 0, 100);
}

function formatTemperature(value: number | null): string {
  if (value === null) {
    return 'N/A';
  }
  return `${value.toFixed(1)} °C`;
}

function buildPolylinePoints(values: number[], min: number, max: number): string {
  if (values.length === 0) {
    return '';
  }

  const range = max - min || 1;
  const drawWidth = CHART_WIDTH - CHART_PADDING * 2;
  const drawHeight = CHART_HEIGHT - CHART_PADDING * 2;
  const step = values.length > 1 ? drawWidth / (values.length - 1) : 0;

  return values
    .map((rawValue, index) => {
      const normalized = clamp((rawValue - min) / range, 0, 1);
      const x = CHART_PADDING + step * index;
      const y = CHART_PADDING + (1 - normalized) * drawHeight;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
}

function buildAreaPoints(polylinePoints: string): string {
  if (!polylinePoints) {
    return '';
  }

  const points = polylinePoints.split(' ');
  const first = points[0];
  const last = points[points.length - 1] ?? first;
  const firstX = first.split(',')[0];
  const lastX = last.split(',')[0];
  const baseline = CHART_HEIGHT - CHART_PADDING;

  return `${polylinePoints} ${lastX},${baseline} ${firstX},${baseline}`;
}

function historyWindowLabel(sampleCount: number): string {
  const seconds = sampleCount * (POLL_INTERVAL_MS / 1000);
  if (seconds < 60) {
    return `${seconds.toFixed(0)}s de histórico`;
  }

  const minutes = seconds / 60;
  if (minutes < 60) {
    return `${minutes.toFixed(1)} min de histórico`;
  }

  return `${(minutes / 60).toFixed(1)}h de histórico`;
}

function LineChart({ series, min = 0, max = 100 }: LineChartProps): JSX.Element {
  return (
    <div className="line-chart" role="img" aria-label={series.map((item) => item.label).join(', ')}>
      <svg viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`} preserveAspectRatio="none">
        {series.map((entry) => {
          const points = buildPolylinePoints(entry.values, min, max);
          if (!points) {
            return null;
          }

          const areaPoints = entry.fillColor ? buildAreaPoints(points) : '';

          return (
            <g key={entry.key}>
              {entry.fillColor && areaPoints ? (
                <polygon points={areaPoints} fill={entry.fillColor} />
              ) : null}
              <polyline
                points={points}
                fill="none"
                stroke={entry.color}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function DashboardPage({ token }: DashboardPageProps): JSX.Element {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      const data = await apiRequest<DashboardOverview>('/dashboard/overview', {}, token);
      setOverview(data);
      setHistory((previous) => {
        const parsedTimestamp = Number.isNaN(Date.parse(data.timestamp))
          ? Date.now()
          : Date.parse(data.timestamp);
        const totalProcesses = Math.max(data.processes.total, 1);

        const nextPoint: HistoryPoint = {
          timestampMs: parsedTimestamp,
          cpuPercent: clamp(data.cpu.loadPercent, 0, 100),
          memoryPercent: clamp(data.memory.usedPercent, 0, 100),
          temperatureCelsius: data.cpu.temperatureCelsius,
          runningPercent: safePercent(data.processes.running, totalProcesses),
          sleepingPercent: safePercent(data.processes.sleeping, totalProcesses),
          blockedPercent: safePercent(data.processes.blocked, totalProcesses),
        };

        const last = previous[previous.length - 1];
        if (last && last.timestampMs === nextPoint.timestampMs) {
          return previous;
        }

        const merged = [...previous, nextPoint];
        if (merged.length <= HISTORY_LIMIT) {
          return merged;
        }

        return merged.slice(merged.length - HISTORY_LIMIT);
      });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    setLoading(true);
    void loadOverview();

    const interval = window.setInterval(() => {
      void loadOverview();
    }, POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(interval);
    };
  }, [loadOverview]);

  const normalizedTemperatureValues = useMemo(() => {
    let lastKnown = 40;

    return history.map((point) => {
      if (point.temperatureCelsius === null) {
        return lastKnown;
      }

      lastKnown = point.temperatureCelsius;
      return point.temperatureCelsius;
    });
  }, [history]);

  const cpuMemorySeries = useMemo<LineSeries[]>(
    () => [
      {
        key: 'cpu',
        label: 'CPU',
        color: '#58f4ac',
        fillColor: 'rgba(88, 244, 172, 0.10)',
        values: history.map((point) => point.cpuPercent),
        currentLabel: `${overview?.cpu.loadPercent.toFixed(1) ?? '0.0'}%`,
      },
      {
        key: 'memory',
        label: 'Memória',
        color: '#66a6ff',
        fillColor: 'rgba(102, 166, 255, 0.10)',
        values: history.map((point) => point.memoryPercent),
        currentLabel: `${overview?.memory.usedPercent.toFixed(1) ?? '0.0'}%`,
      },
    ],
    [history, overview],
  );

  const temperatureSeries = useMemo<LineSeries[]>(
    () => [
      {
        key: 'temperature',
        label: 'Temperatura',
        color: '#ffb454',
        fillColor: 'rgba(255, 180, 84, 0.12)',
        values: normalizedTemperatureValues,
        currentLabel: formatTemperature(overview?.cpu.temperatureCelsius ?? null),
      },
    ],
    [normalizedTemperatureValues, overview],
  );

  const processTotal = Math.max(overview?.processes.total ?? 1, 1);
  const runningPercent = safePercent(overview?.processes.running ?? 0, processTotal);
  const sleepingPercent = safePercent(overview?.processes.sleeping ?? 0, processTotal);
  const blockedPercent = safePercent(overview?.processes.blocked ?? 0, processTotal);

  if (loading && !overview) {
    return <p>Carregando métricas...</p>;
  }

  if (error && !overview) {
    return <p className="error-text">{error}</p>;
  }

  if (!overview) {
    return <p>Sem dados disponíveis.</p>;
  }

  return (
    <section className="dashboard-section">
      <h2>Dashboard</h2>

      <div className="monitor-grid">
        <article className="panel monitor-card">
          <div className="monitor-header">
            <h3>Uso em tempo real</h3>
            <span className="badge">{historyWindowLabel(history.length)}</span>
          </div>
          <LineChart series={cpuMemorySeries} min={0} max={100} />
          <div className="monitor-legend">
            {cpuMemorySeries.map((entry) => (
              <span className="legend-item" key={entry.key}>
                <span className="legend-dot" style={{ background: entry.color }} />
                {entry.label}: {entry.currentLabel}
              </span>
            ))}
          </div>
        </article>

        <article className="panel monitor-card">
          <div className="monitor-header">
            <h3>Temperatura (histórico)</h3>
            <span className="badge">{formatTemperature(overview.cpu.temperatureCelsius)}</span>
          </div>
          <LineChart series={temperatureSeries} min={20} max={100} />
          <p className="proc-note">
            Atualização automática a cada {(POLL_INTERVAL_MS / 1000).toFixed(0)}s.
          </p>
        </article>

        <article className="panel monitor-card">
          <div className="monitor-header">
            <h3>Estados de processos</h3>
            <span className="badge">{overview.processes.total} total</span>
          </div>
          <div className="proc-meters">
            <div className="proc-row">
              <div className="proc-label">
                <span>Running</span>
                <small>
                  {overview.processes.running} ({runningPercent.toFixed(1)}%)
                </small>
              </div>
              <div className="proc-bar">
                <span style={{ width: `${runningPercent}%`, background: '#58f4ac' }} />
              </div>
            </div>

            <div className="proc-row">
              <div className="proc-label">
                <span>Sleeping</span>
                <small>
                  {overview.processes.sleeping} ({sleepingPercent.toFixed(1)}%)
                </small>
              </div>
              <div className="proc-bar">
                <span style={{ width: `${sleepingPercent}%`, background: '#66a6ff' }} />
              </div>
            </div>

            <div className="proc-row">
              <div className="proc-label">
                <span>Blocked</span>
                <small>
                  {overview.processes.blocked} ({blockedPercent.toFixed(1)}%)
                </small>
              </div>
              <div className="proc-bar">
                <span style={{ width: `${blockedPercent}%`, background: '#ff7e79' }} />
              </div>
            </div>
          </div>
        </article>
      </div>

      <div className="cards-grid">
        <article className="card">
          <h3>Servidor</h3>
          <p>{overview.host.hostname}</p>
          <small>{overview.host.platform} / {overview.host.kernel}</small>
        </article>

        <article className="card">
          <h3>Uptime</h3>
          <p>{overview.uptime.human}</p>
          <small>{overview.uptime.seconds} segundos</small>
        </article>

        <article className="card">
          <h3>CPU</h3>
          <p>{overview.cpu.cores} núcleos</p>
          <small>Carga: {overview.cpu.loadPercent}%</small>
        </article>

        <article className="card">
          <h3>Temperatura</h3>
          <p>{formatTemperature(overview.cpu.temperatureCelsius)}</p>
          <small>Leitura via sensors/system</small>
        </article>

        <article className="card">
          <h3>Memória usada</h3>
          <p>{overview.memory.usedMiB.toFixed(2)} MiB</p>
          <small>Total: {overview.memory.totalMiB.toFixed(2)} MiB</small>
        </article>

        <article className="card">
          <h3>Memória livre</h3>
          <p>{overview.memory.freeMiB.toFixed(2)} MiB</p>
          <small>Uso: {overview.memory.usedPercent}%</small>
        </article>

        <article className="card">
          <h3>Processos</h3>
          <p>{overview.processes.total}</p>
          <small>Running: {overview.processes.running}</small>
        </article>

        <article className="card">
          <h3>Outros estados</h3>
          <p>Sleeping: {overview.processes.sleeping}</p>
          <small>Blocked: {overview.processes.blocked}</small>
        </article>
      </div>

      {error ? <p className="error-text">{error}</p> : null}
      <p className="muted">Última atualização: {new Date(overview.timestamp).toLocaleString()}</p>
    </section>
  );
}
