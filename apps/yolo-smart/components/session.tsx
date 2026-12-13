import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { createStore, type RideMode, type TripCosts } from "@yolo/mock-client";

const store = createStore();
type SmartUser = (typeof store.smartUsers)[number];
type Decision = ReturnType<typeof store.smartList>[number];

type SmartValue = {
  user: SmartUser | null;
  target: SmartUser["target"];
  decision: Decision | null;
  signIn: (email: string, password: string) => ReturnType<typeof store.smartSignIn>;
  signUp: (input: {
    name: string;
    email: string;
    password: string;
  }) => ReturnType<typeof store.smartSignUp>;
  verify: (email: string, code: string) => ReturnType<typeof store.smartVerify>;
  signOut: () => void;
  setTarget: (target: { mode: RideMode; amountCents: number }) => void;
  costs: TripCosts;
  decide: (input: {
    minutes: number;
    kilometers: number;
    fareCents: number;
    costs: TripCosts;
  }) => ReturnType<typeof store.smartQuote>;
  history: () => Decision[];
  closeDecision: (id: string) => ReturnType<typeof store.smartClose>;
};

const SmartContext = createContext<SmartValue | null>(null);

export function SmartSession({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [costs, setCosts] = useState<TripCosts>({
    pickupKm: 3,
    litersPer100Km: 8,
    fuelPricePerLiterCents: 160_000,
    maintenancePerKmCents: 8_000,
    commissionPercent: 20,
  });
  const user = userId ? (store.smartUsers.find((item) => item.id === userId) ?? null) : null;

  const value = useMemo<SmartValue>(() => {
    void revision;
    return {
      user,
      target: user?.target ?? null,
      decision,
      costs,
      signIn(email, password) {
        const result = store.smartSignIn(email, password);
        if (result.ok) setUserId(result.user.id);
        return result;
      },
      signUp(input) {
        return store.smartSignUp(input);
      },
      verify(email, code) {
        const result = store.smartVerify(email, code);
        if (result.ok) setUserId(result.user.id);
        return result;
      },
      signOut() {
        setUserId(null);
        setDecision(null);
      },
      setTarget(target) {
        if (!user) return;
        store.smartSetTarget(user.id, target);
        setRevision((current) => current + 1);
      },
      decide(input) {
        if (!user) return { ok: false, error: "meta" };
        setCosts(input.costs);
        const result = store.smartQuote(user.id, input);
        if (result.ok) {
          setDecision(result.decision);
          setRevision((current) => current + 1);
        }
        return result;
      },
      history() {
        return user ? store.smartList(user.id) : [];
      },
      closeDecision(id) {
        if (!user) return { ok: false, error: "decision" };
        const result = store.smartClose(user.id, id);
        setRevision((current) => current + 1);
        return result;
      },
    };
  }, [user, revision, decision, costs]);

  return <SmartContext.Provider value={value}>{children}</SmartContext.Provider>;
}

export function useSmartSession() {
  const value = useContext(SmartContext);
  if (!value) throw new Error("La sesión de Smart está fuera del layout");
  return value;
}
