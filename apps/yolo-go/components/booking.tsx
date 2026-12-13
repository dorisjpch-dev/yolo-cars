import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { createStore, quoteStay } from "@yolo/mock-client";

const store = createStore();

export function argentinaIso(date: string, time: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const parsed = Date.parse(`${date}T${time}:00-03:00`);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString();
}

export function formatWhen(iso: string) {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function pesos(cents: number) {
  return `$${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(cents / 100)}`;
}

type SearchInput = {
  pickupBranchId: string;
  returnBranchId: string;
  pickupAt: string;
  returnAt: string;
};

type ListedCategory = Extract<ReturnType<typeof store.search>, { ok: true }>["categories"][number];

type Outcome =
  | { ok: true; reservationId: string }
  | { ok: false; error: "stock" | "rango" | "categoria" | "cotizacion" };

type BookingValue = {
  branches: typeof store.branches;
  catalog: typeof store.categories;
  coverages: typeof store.coverages;
  extras: typeof store.extras;
  search: SearchInput | null;
  categories: ListedCategory[];
  categoryId: string | null;
  coverageId: string | null;
  extraIds: string[];
  outcome: Outcome | null;
  paymentMethod: "tarjeta" | "transferencia" | "efectivo";
  reservations: typeof store.reservations;
  runSearch: (input: SearchInput) => ReturnType<typeof store.search>;
  selectCategory: (id: string) => void;
  selectCoverage: (id: string) => void;
  toggleExtra: (id: string) => void;
  quote: () => ReturnType<typeof quoteStay> | null;
  setPaymentMethod: (method: "tarjeta" | "transferencia" | "efectivo") => void;
  confirm: (holder: { name: string; email: string }) => Outcome;
  cancel: (id: string) => ReturnType<typeof store.cancelReservation>;
};

const BookingContext = createContext<BookingValue | null>(null);

export function GoBooking({ children }: { children: ReactNode }) {
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState<SearchInput | null>(null);
  const [categories, setCategories] = useState<ListedCategory[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [coverageId, setCoverageId] = useState<string | null>(null);
  const [extraIds, setExtraIds] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"tarjeta" | "transferencia" | "efectivo">(
    "tarjeta",
  );
  const quoteRef = useRef<{ key: string; id: string } | null>(null);

  const value = useMemo<BookingValue>(() => {
    void revision;
    return {
      branches: store.branches,
      catalog: store.categories,
      coverages: store.coverages,
      extras: store.extras,
      search,
      categories,
      categoryId,
      coverageId,
      extraIds,
      outcome,
      paymentMethod,
      reservations: store.reservations,
      runSearch(input) {
        const result = store.search(input.pickupAt, input.returnAt);
        if (result.ok) {
          quoteRef.current = null;
          setSearch(input);
          setCategories(result.categories);
          setCategoryId(null);
          setCoverageId(null);
          setExtraIds([]);
          setOutcome(null);
        }
        return result;
      },
      selectCategory(id) {
        setCategoryId(id);
      },
      selectCoverage(id) {
        setCoverageId(id);
      },
      toggleExtra(id) {
        setExtraIds((current) =>
          current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
        );
      },
      setPaymentMethod,
      quote() {
        if (!search || !categoryId) return null;
        const category = store.categories.find((item) => item.id === categoryId);
        const coverage = store.coverages.find((item) => item.id === coverageId);
        if (!category || !coverage) return null;
        const extrasDailyCents = store.extras
          .filter((item) => extraIds.includes(item.id))
          .reduce((sum, item) => sum + item.dailyFeeCents, 0);
        const stay = quoteStay({
          pickupAt: search.pickupAt,
          returnAt: search.returnAt,
          dailyRateCents: category.dailyRateCents,
          coverageDailyCents: coverage.dailyFeeCents,
          extrasDailyCents,
        });
        const key = JSON.stringify({
          pickupAt: search.pickupAt,
          returnAt: search.returnAt,
          categoryId,
          coverageId,
          extraIds,
        });
        if (quoteRef.current?.key !== key) {
          const issued = store.issueQuote({
            categoryId,
            pickupAt: search.pickupAt,
            returnAt: search.returnAt,
            coverageDailyCents: coverage.dailyFeeCents,
            extrasDailyCents,
          });
          if (issued.ok) quoteRef.current = { key, id: issued.quote.id };
        }
        return stay;
      },
      confirm(holder) {
        if (!search || !categoryId || !coverageId) {
          const failed = { ok: false as const, error: "categoria" as const };
          setOutcome(failed);
          return failed;
        }
        const coverage = store.coverages.find((item) => item.id === coverageId);
        const extrasDailyCents = store.extras
          .filter((item) => extraIds.includes(item.id))
          .reduce((sum, item) => sum + item.dailyFeeCents, 0);
        const key = JSON.stringify({
          pickupAt: search.pickupAt,
          returnAt: search.returnAt,
          categoryId,
          coverageId,
          extraIds,
        });
        if (quoteRef.current?.key !== key) {
          const issued = store.issueQuote({
            categoryId,
            pickupAt: search.pickupAt,
            returnAt: search.returnAt,
            coverageDailyCents: coverage?.dailyFeeCents ?? 0,
            extrasDailyCents,
          });
          if (issued.ok) quoteRef.current = { key, id: issued.quote.id };
        }
        const result = store.createReservation({
          categoryId,
          pickupAt: search.pickupAt,
          returnAt: search.returnAt,
          coverageDailyCents: coverage?.dailyFeeCents ?? 0,
          extrasDailyCents,
          holderName: holder.name,
          holderEmail: holder.email,
          pickupBranchId: search.pickupBranchId,
          returnBranchId: search.returnBranchId,
          quoteId: quoteRef.current?.id,
          paymentMethod,
        });
        const next: Outcome = result.ok
          ? { ok: true, reservationId: result.reservation.id }
          : {
              ok: false,
              error:
                result.error === "stock" ||
                result.error === "rango" ||
                result.error === "cotizacion"
                  ? result.error
                  : "categoria",
            };
        setOutcome(next);
        setRevision((current) => current + 1);
        return next;
      },
      cancel(id) {
        const result = store.cancelReservation(id);
        setRevision((current) => current + 1);
        return result;
      },
    };
  }, [revision, search, categories, categoryId, coverageId, extraIds, outcome, paymentMethod]);

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useGoBooking() {
  const value = useContext(BookingContext);
  if (!value) throw new Error("La reserva de Go está fuera del layout");
  return value;
}
