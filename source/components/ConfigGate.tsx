import { FormEvent, useState } from "react";
import { saveConnection, testConnection } from "../api/client";

export function ConfigGate({ onConnected }: { onConnected: () => void }) {
  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!baseUrl.trim() || !apiKey.trim()) {
      setError("Preencha a URL do backend e a chave de API.");
      return;
    }

    setTesting(true);
    try {
      await testConnection({ baseUrl, apiKey });
      saveConnection({ baseUrl, apiKey });
      onConnected();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao conectar.");
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="gate-shell">
      <div className="gate-card">
        <div className="gate-title">
          <span className="brand-dot" />
          JANUS
        </div>
        <div className="gate-sub">Conectar ao backend para controlar os dispositivos.</div>

        <form onSubmit={handleSubmit}>
          <div className="gate-field">
            <label htmlFor="baseUrl">URL do backend</label>
            <input
              id="baseUrl"
              type="url"
              placeholder="https://janus-webapi.seu-usuario.workers.dev"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              autoComplete="off"
            />
          </div>

          <div className="gate-field">
            <label htmlFor="apiKey">Chave de API (FRONTEND_API_KEY)</label>
            <input
              id="apiKey"
              type="password"
              placeholder="••••••••••••"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="gate-hint">
            Ficam salvos apenas neste navegador (localStorage), nunca enviados a
            mais ninguém além do backend configurado.
          </div>

          {error && <div className="form-feedback error">{error}</div>}

          <button className="primary-button" type="submit" disabled={testing}>
            {testing ? "Conectando..." : "Conectar"}
          </button>
        </form>
      </div>
    </div>
  );
}
