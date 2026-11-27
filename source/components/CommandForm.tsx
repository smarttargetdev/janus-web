import { useState } from "react";
import { api } from "../api/client";
import type { CameraFacing, CommandType } from "../types";

const TYPE_LABELS: Record<CommandType, string> = {
  AUDIO: "Áudio",
  VIDEO: "Vídeo",
  PHOTO: "Foto",
};

export function CommandForm({
  deviceId,
  onIssued,
}: {
  deviceId: string;
  onIssued: () => void;
}) {
  const [type, setType] = useState<CommandType>("VIDEO");
  const [duration, setDuration] = useState(10);
  const [camera, setCamera] = useState<CameraFacing>("BACK");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(
    null
  );

  async function handleSubmit() {
    setSending(true);
    setFeedback(null);
    try {
      await api.createCommand(deviceId, {
        type,
        durationSeconds: type === "PHOTO" ? undefined : duration,
        camera: type === "AUDIO" ? undefined : camera,
      });
      setFeedback({ kind: "ok", text: "Comando enviado. Aguardando o dispositivo." });
      onIssued();
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Falha ao enviar comando.",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="panel">
      <div className="panel-header">NOVO COMANDO</div>
      <div className="panel-body">
        <div className="type-switch">
          {(["VIDEO", "AUDIO", "PHOTO"] as CommandType[]).map((t) => (
            <button
              key={t}
              className={`type-option ${type === t ? "selected" : ""}`}
              onClick={() => setType(t)}
              type="button"
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="form-row">
          {type !== "PHOTO" && (
            <div className="field">
              <label htmlFor="duration">Duração (s)</label>
              <input
                id="duration"
                type="number"
                min={1}
                max={600}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
              />
            </div>
          )}

          {type !== "AUDIO" && (
            <div className="field">
              <label>Câmera</label>
              <div className="camera-toggle">
                <button
                  type="button"
                  className={camera === "BACK" ? "selected" : ""}
                  onClick={() => setCamera("BACK")}
                >
                  Traseira
                </button>
                <button
                  type="button"
                  className={camera === "FRONT" ? "selected" : ""}
                  onClick={() => setCamera("FRONT")}
                >
                  Frontal
                </button>
              </div>
            </div>
          )}

          <button
            className="primary-button"
            onClick={handleSubmit}
            disabled={sending}
            type="button"
          >
            {sending ? "Enviando..." : "Enviar comando"}
          </button>
        </div>

        {feedback && (
          <div className={`form-feedback ${feedback.kind}`}>{feedback.text}</div>
        )}
      </div>
    </div>
  );
}
