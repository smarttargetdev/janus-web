export type CommandType = "AUDIO" | "VIDEO" | "PHOTO";
export type CameraFacing = "FRONT" | "BACK";
export type CommandStatus =
  | "pending"
  | "dispatched"
  | "started"
  | "completed"
  | "failed";

export interface Device {
  id: string;
  deviceModel: string | null;
  appVersion: string | null;
  registeredAt: number;
  lastSeenAt: number;
}

export interface Command {
  id: string;
  deviceId: string;
  type: CommandType;
  durationSeconds: number;
  camera: CameraFacing;
  status: CommandStatus;
  message: string | null;
  mimeType: string | null;
  createdAt: number;
  dispatchedAt: number | null;
  startedAt: number | null;
  completedAt: number | null;
  hasFile: boolean;
}

export const ACTIVE_STATUSES: CommandStatus[] = [
  "pending",
  "dispatched",
  "started",
];
