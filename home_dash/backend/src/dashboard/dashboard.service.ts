import { Injectable } from '@nestjs/common';
import * as os from 'node:os';
import si from 'systeminformation';

type DashboardOverview = {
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

function toMiB(bytes: number): number {
  return Number((bytes / 1024 / 1024).toFixed(2));
}

function formatUptime(totalSeconds: number): string {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  const chunks: string[] = [];
  if (days > 0) {
    chunks.push(`${days}d`);
  }
  if (hours > 0 || days > 0) {
    chunks.push(`${hours}h`);
  }
  chunks.push(`${minutes}m`);

  return chunks.join(' ');
}

@Injectable()
export class DashboardService {
  async getOverview(): Promise<DashboardOverview> {
    const [currentLoad, mem, processes] = await Promise.all([
      si.currentLoad(),
      si.mem(),
      si.processes(),
    ]);

    const uptimeSeconds = Math.floor(os.uptime());
    let temperatureCelsius: number | null = null;

    try {
      const cpuTemperature = await si.cpuTemperature();
      const temp = cpuTemperature.main;
      if (typeof temp === 'number' && temp > 0) {
        temperatureCelsius = Number(temp.toFixed(1));
      }
    } catch {
      temperatureCelsius = null;
    }

    return {
      host: {
        hostname: os.hostname(),
        platform: os.platform(),
        kernel: os.release(),
      },
      uptime: {
        seconds: uptimeSeconds,
        human: formatUptime(uptimeSeconds),
      },
      cpu: {
        cores: os.cpus().length,
        loadPercent: Number(currentLoad.currentLoad.toFixed(2)),
        temperatureCelsius,
      },
      memory: {
        totalMiB: toMiB(mem.total),
        usedMiB: toMiB(mem.used),
        freeMiB: toMiB(mem.available),
        usedPercent: Number(((mem.used / mem.total) * 100).toFixed(2)),
      },
      processes: {
        total: processes.all,
        running: processes.running,
        sleeping: processes.sleeping ?? 0,
        blocked: processes.blocked ?? 0,
      },
      timestamp: new Date().toISOString(),
    };
  }
}
