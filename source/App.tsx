import { useState } from "react";
import { loadConnection } from "./api/client";
import { ConfigGate } from "./components/ConfigGate";
import { Sidebar } from "./components/Sidebar";
import { CommandForm } from "./components/CommandForm";
import { CommandHistory } from "./components/CommandHistory";

export default function App() {
  const [connected, setConnected] = useState(() => loadConnection() !== null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  if (!connected) {
    return <ConfigGate onConnected={() => setConnected(true)} />;
  }

  return (
    <div className="app-shell">
      <Sidebar
        selectedDeviceId={selectedDeviceId}
        onSelectDevice={setSelectedDeviceId}
        onDisconnect={() => {
          setConnected(false);
          setSelectedDeviceId(null);
        }}
      />

      <main className="main">
        {!selectedDeviceId ? (
          <div className="main-placeholder">
            Selecione um dispositivo à esquerda para enviar comandos.
          </div>
        ) : (
          <>
            <div className="console-header">
              <div>
                <div className="console-title">Console do dispositivo</div>
                <div className="console-subtitle">{selectedDeviceId}</div>
              </div>
            </div>

            <CommandForm
              deviceId={selectedDeviceId}
              onIssued={() => setRefreshToken((t) => t + 1)}
            />
            <CommandHistory deviceId={selectedDeviceId} refreshToken={refreshToken} />
          </>
        )}
      </main>
    </div>
  );
}
