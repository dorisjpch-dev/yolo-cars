import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { createStore } from "@yolo/mock-client";

const store = createStore();
type Driver = (typeof store.drivers)[keyof typeof store.drivers];
type Pace = "normal" | "lenta";

type SessionValue = {
  driver: Driver | null;
  pace: Pace;
  armed: boolean;
  setPace: (pace: Pace) => void;
  armFailure: () => void;
  pause: () => Promise<{ ok: true } | { ok: false; error: "red" }>;
  signIn: (email: string, password: string) => ReturnType<typeof store.signIn>;
  signOut: () => void;
  ledger: () => ReturnType<typeof store.listLedger>;
  vehicle: () => ReturnType<typeof store.getVehicle>;
  documents: () => ReturnType<typeof store.listDocuments>;
  startPayment: (
    installments: number,
    amountCents?: number,
    idempotencyKey?: string,
  ) => ReturnType<typeof store.startPayment>;
  completePayment: (
    id: string,
    outcome: "succeeded" | "cancelled" | "failed",
  ) => ReturnType<typeof store.completePayment>;
};

const SessionContext = createContext<SessionValue | null>(null);

export function DriveSession({ children }: { children: ReactNode }) {
  const [driverId, setDriverId] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [pace, setPace] = useState<Pace>("normal");
  const [armed, setArmed] = useState(false);
  const failNext = useRef(false);
  const driver = driverId
    ? (Object.values(store.drivers).find((item) => item.id === driverId) ?? null)
    : null;

  const value = useMemo<SessionValue>(() => {
    void revision;
    return {
      driver,
      pace,
      armed,
      setPace,
      armFailure() {
        failNext.current = true;
        setArmed(true);
      },
      async pause() {
        await new Promise((resolve) => setTimeout(resolve, pace === "lenta" ? 1400 : 400));
        if (!failNext.current) return { ok: true as const };
        failNext.current = false;
        setArmed(false);
        return { ok: false as const, error: "red" as const };
      },
      signIn(email, password) {
        const result = store.signIn(email, password);
        if (result.ok) setDriverId(result.driver.id);
        return result;
      },
      signOut() {
        setDriverId(null);
      },
      ledger() {
        return driver ? store.listLedger(driver.id) : [];
      },
      vehicle() {
        return driver ? store.getVehicle(driver.id) : null;
      },
      documents() {
        return driver ? store.listDocuments(driver.id) : [];
      },
      startPayment(installments, amountCents, idempotencyKey) {
        if (!driver) throw new Error("chofer");
        return store.startPayment(driver.id, installments, amountCents, idempotencyKey);
      },
      completePayment(id, outcome) {
        const payment = store.completePayment(id, outcome);
        setRevision((current) => current + 1);
        return payment;
      },
    };
  }, [armed, driver, pace, revision]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useDriveSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("La sesión de Drive está fuera del layout");
  return value;
}
