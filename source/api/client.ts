import type { CameraFacing, Command, CommandType, Device } from "../types";

const STORAGE_KEY = "janus.connection";

export interface Connection {
  baseUrl: string;
  apiKey: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

export function loadConnection(): Connection | null {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Connection;
    if (parsed.baseUrl && parsed.apiKey) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function saveConnection(conn: Connection): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ baseUrl: normalizeBaseUrl(conn.baseUrl), apiKey: conn.apiKey })
  );
}

export function clearConnection(): void {
  localStorage.removeItem(STORAGE_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const conn = loadConnection();
  if (!conn) {
    throw new ApiError("Nenhuma conexão configurada.", 0);
  }

  let res: Response;
  try {
    res = await fetch(`${conn.baseUrl}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${conn.apiKey}`,
        ...(options.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      "Não foi possível alcançar o backend. Verifique a URL e a conexão de rede.",
      0
    );
  }

  if (!res.ok) {
    let message = `Erro ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // resposta sem corpo JSON; mantém mensagem genérica
    }
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Testa a conexão chamando um endpoint leve e autenticado. */
export async function testConnection(conn: Connection): Promise<void> {
  const base = normalizeBaseUrl(conn.baseUrl);
  let res: Response;
  try {
    res = await fetch(`${base}/api/frontend/devices`, {
      headers: { Authorization: `Bearer ${conn.apiKey}` },
    });
  } catch {
    throw new ApiError("Não foi possível alcançar essa URL.", 0);
  }
  if (res.status === 401) {
    throw new ApiError("Chave de API rejeitada pelo backend.", 401);
  }
  if (!res.ok) {
    throw new ApiError(`Backend respondeu com erro ${res.status}.`, res.status);
  }
}

export const api = {
  listDevices(): Promise<Device[]> {
    return request<{ devices: Device[] }>("/api/frontend/devices").then(
      (r) => r.devices
    );
  },

  listCommands(deviceId: string, limit = 50): Promise<Command[]> {
    return request<{ commands: Command[] }>(
      `/api/frontend/devices/${encodeURIComponent(deviceId)}/commands?limit=${limit}`
    ).then((r) => r.commands);
  },

  createCommand(
    deviceId: string,
    payload: { type: CommandType; durationSeconds?: number; camera?: CameraFacing }
  ): Promise<{ id: string; status: string }> {
    return request(`/api/frontend/devices/${encodeURIComponent(deviceId)}/commands`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },

  /** Baixa o arquivo de uma gravação concluída e devolve uma Object URL + mime type. */
  async fetchRecording(commandId: string): Promise<{ url: string; mimeType: string }> {
    const conn = loadConnection();
    if (!conn) throw new ApiError("Nenhuma conexão configurada.", 0);

    const res = await fetch(
      `${conn.baseUrl}/api/frontend/commands/${encodeURIComponent(commandId)}/file`,
      { headers: { Authorization: `Bearer ${conn.apiKey}` } }
    );
    if (!res.ok) {
      let message = `Erro ${res.status}`;
      try {
        const body = (await res.json()) as { error?: string };
        if (body.error) message = body.error;
      } catch {
        // ignore
      }
      throw new ApiError(message, res.status);
    }
    const mimeType = res.headers.get("Content-Type") ?? "application/octet-stream";
    const blob = await res.blob();
    return { url: URL.createObjectURL(blob), mimeType };
  },
};
