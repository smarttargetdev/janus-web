import { useEffect, useState } from "react";
import { api } from "../api/client";
import type { Command } from "../types";

export function RecordingModal({
  command,
  onClose,
}: {
  command: Command;
  onClose: () => void;
}) {
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "ready"; url: string; mimeType: string }
    | { status: "error"; message: string }
  >({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    api
      .fetchRecording(command.id)
      .then(({ url, mimeType }) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        objectUrl = url;
        setState({ status: "ready", url, mimeType });
      })
      .catch((err) => {
        if (!cancelled) {
          setState({
            status: "error",
            message: err instanceof Error ? err.message : "Falha ao carregar gravação.",
          });
        }
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [command.id]);

  const fileName = `${command.type.toLowerCase()}-${command.id.slice(0, 8)}`;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>
            {command.type} · {new Date(command.createdAt).toLocaleString("pt-BR")}
          </span>
          <button className="modal-close" onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </div>
        <div className="modal-body">
          {state.status === "loading" && <span className="message-text">Carregando...</span>}

          {state.status === "error" && (
            <span className="form-feedback error">{state.message}</span>
          )}

          {state.status === "ready" && (
            <>
              {state.mimeType.startsWith("audio/") && (
                <audio src={state.url} controls autoPlay />
              )}
              {state.mimeType.startsWith("video/") && (
                <video src={state.url} controls autoPlay />
              )}
              {state.mimeType.startsWith("image/") && (
                <img src={state.url} alt={`Captura ${command.type}`} />
              )}
              {!state.mimeType.startsWith("audio/") &&
                !state.mimeType.startsWith("video/") &&
                !state.mimeType.startsWith("image/") && (
                  <span className="message-text">
                    Tipo de arquivo não exibível diretamente ({state.mimeType}).
                  </span>
                )}
              <a
                className="download-link"
                href={state.url}
                download={fileName}
              >
                Baixar arquivo original
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
