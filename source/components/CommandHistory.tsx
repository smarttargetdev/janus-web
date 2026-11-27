import { useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import { ACTIVE_STATUSES, type Command, type CommandStatus } from "../types";
import { RecordingModal } from "./RecordingModal";

const ACTIVE_POLL_MS = 3_000;
const IDLE_POLL_MS = 15_000;

const STATUS_LABELS: Record<CommandStatus, string> = {
  pending: "pendente",
  dispatched: "enviado ao agente",
  started: "gravando",
  completed: "concluído",
  failed: "falhou",
};

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function CommandHistory({
  deviceId,
  refreshToken,
}: {
  deviceId: string;
  refreshToken: number;
}) {
  const [commands, setCommands] = useState<Command[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Command | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const result = await api.listCommands(deviceId, 50);
        if (cancelled) return;
        setCommands(result);
        setError(null);

        const hasActive = result.some((c) => ACTIVE_STATUSES.includes(c.status));
        timeoutRef.current = window.setTimeout(
          load,
          hasActive ? ACTIVE_POLL_MS : IDLE_POLL_MS
        );
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Falha ao carregar histórico.");
          timeoutRef.current = window.setTimeout(load, IDLE_POLL_MS);
        }
      }
    }

    load();
    return () => {
      cancelled = true;
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deviceId, refreshToken]);

  return (
    <div className="panel">
      <div className="panel-header">HISTÓRICO</div>
      <div className="panel-body">
        {error && <div className="form-feedback error">{error}</div>}

        {!error && commands.length === 0 && (
          <span className="message-text">Nenhum comando enviado a este dispositivo ainda.</span>
        )}

        {commands.length > 0 && (
          <table className="history-table">
            <thead>
              <tr>
                <th>Horário</th>
                <th>Tipo</th>
                <th>Parâmetros</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {commands.map((cmd) => (
                <tr key={cmd.id}>
                  <td className="cell-time">{formatTime(cmd.createdAt)}</td>
                  <td>{cmd.type}</td>
                  <td className="message-text">
                    {cmd.type !== "PHOTO" && `${cmd.durationSeconds}s`}
                    {cmd.type !== "AUDIO" && (cmd.type !== "PHOTO" ? " · " : "")}
                    {cmd.type !== "AUDIO" && (cmd.camera === "FRONT" ? "frontal" : "traseira")}
                  </td>
                  <td>
                    <span className={`badge status-${cmd.status}`}>
                      <span className="dot" />
                      {STATUS_LABELS[cmd.status]}
                    </span>
                    {cmd.status === "failed" && cmd.message && (
                      <div className="message-text">{cmd.message}</div>
                    )}
                  </td>
                  <td>
                    {cmd.status === "completed" && cmd.hasFile && (
                      <button className="view-link" onClick={() => setViewing(cmd)}>
                        Ver
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {viewing && <RecordingModal command={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
