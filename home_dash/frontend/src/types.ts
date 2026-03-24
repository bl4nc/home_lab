export type UserRole = 'admin' | 'viewer';

export type SafeUser = {
  id: number;
  username: string;
  role: UserRole;
  createdAt?: string;
};

export type LoginResponse = {
  accessToken: string;
  user: SafeUser;
};

export type AuthMode = {
  localBypass: boolean;
  requireAuth: boolean;
  host: string;
};

export type DashboardOverview = {
  host: {
    hostname: string;
    platform: string;
    kernel: string;
  };
  uptime: {
    seconds: number;
    human: string;
  };
  cpu: {
    cores: number;
    loadPercent: number;
    temperatureCelsius: number | null;
  };
  memory: {
    totalMiB: number;
    usedMiB: number;
    freeMiB: number;
    usedPercent: number;
  };
  processes: {
    total: number;
    running: number;
    sleeping: number;
    blocked: number;
  };
  timestamp: string;
};

export type HomelabApplication = {
  id: number;
  name: string;
  iconUrl: string | null;
  localUrl: string | null;
  externalUrl: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
};
