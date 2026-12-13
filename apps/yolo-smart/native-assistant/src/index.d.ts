export type CaptureStatus = {
  captureSupported: boolean;
  overlayPermitted: boolean;
  sessionActive: boolean;
  ocrAvailable: boolean;
  limitation: string | null;
};

export type CaptureReading = {
  session: number;
  state: "cumple" | "debajo" | "incompleta" | "oculta";
  perKmCents: number | null;
  perHourCents: number | null;
  ageMs: number;
  ocrLatencyMs: number;
  displayLatencyMs: number;
  fareCents: number | null;
  totalMeters: number | null;
  totalSeconds: number | null;
};

export function getStatus(): Promise<CaptureStatus>;
export function allowOverlay(): Promise<void>;
export function startAnalysis(
  targetCents: number,
  includePickup: boolean,
  mode: "per_km" | "per_hour",
): Promise<{ ok: boolean; reason: string | null }>;
export function stopAnalysis(): Promise<void>;
export function addReadingListener(listener: (reading: CaptureReading) => void): { remove(): void };
