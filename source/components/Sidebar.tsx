import { useEffect, useState } from "react";
import { api, clearConnection } from "../api/client";
import type { Device } from "../types";

const POLL_MS = 10_000;
const ONLINE_THRESHOLD_MS = 60_000;

function relativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 10) return "agora";
  if (diffSec < 60) return `${diffSec}s atrás`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}min atrás`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h atrás`;
  return `${Math.floor(diffHr / 24)}d atrás`;
}

export function Sidebar({
  selectedDeviceId,
  onSelectDevice,
  onDisconnect,
}: {
  selectedDeviceId: string | null;
  onSelectDevice: (deviceId: string) => void;
  onDisconnect: () => void;
}) {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const result = await api.listDevices();
        if (!cancelled) {
          setDevices(result);
          setLoadError(null);
          setLoaded(true);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Falha ao carregar dispositivos.");
          setLoaded(true);
        }
      }
    }

    load();
    const interval = setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  function handleDisconnect() {
    clearConnection();
    onDisconnect();
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="brand">
          <span className="brand-dot" />
          JANUS
        </div>
        <div className="brand-sub">DISPOSITIVOS</div>
      </div>

      <div className="device-list">
        {!loaded && <div className="empty-state">Carregando...</div>}

        {loaded && loadError && <div className="empty-state">{loadError}</div>}

        {loaded && !loadError && devices.length === 0 && (
          <div className="empty-state">
            Nenhum dispositivo registrado ainda. Instale e abra o Janus Agent em
            um aparelho Android para que ele apareça aqui.
          </div>
        )}

        {devices.map((d) => {
          const online = Date.now() - d.lastSeenAt < ONLINE_THRESHOLD_MS;
          return (
            <button
              key={d.id}
              className={`device-item ${d.id === selectedDeviceId ? "active" : ""}`}
              onClick={() => onSelectDevice(d.id)}
            >
              <div className="device-item-top">
                <span className="device-name">{d.deviceModel ?? "Dispositivo"}</span>
                <span className={`presence-dot ${online ? "online" : "offline"}`} />
              </div>
              <span className="device-id">{d.id}</span>
              <span className="device-meta">
                visto {relativeTime(d.lastSeenAt)}
                {d.appVersion ? ` · v${d.appVersion}` : ""}
              </span>
            </button>
          );
        })}
      </div>

      <div className="sidebar-footer">
        <button className="link-button" onClick={handleDisconnect}>
          Trocar conexão
        </button>
      </div>
    </aside>
  );
}
