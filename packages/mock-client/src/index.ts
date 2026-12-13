export type RideMode = "per_hour" | "per_km";

export { evaluateGross, nextRecommendation, parseOfferLayout, parseOfferLines } from "./gross";
export type { GrossMode, GrossVerdict, ParsedOffer, StableState } from "./gross";

export function quoteInstallments(amountCents: number) {
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new Error("monto");
  }
  return [1, 2, 3, 4, 5, 6].map((installments) => {
    const surchargeCents = Math.round(amountCents * 0.05 * (installments - 1));
    return { installments, surchargeCents, totalCents: amountCents + surchargeCents };
  });
}

export function quoteRide(input: {
  minutes: number;
  kilometers: number;
  fareCents: number;
  mode: RideMode;
  targetCents: number;
}) {
  if (input.minutes <= 0 || input.kilometers <= 0 || input.fareCents <= 0) {
    return { ok: false as const, error: "divisor" as const };
  }
  const rateCents =
    input.mode === "per_hour"
      ? Math.round(input.fareCents / (input.minutes / 60))
      : Math.round(input.fareCents / input.kilometers);
  return { ok: true as const, rateCents, meetsTarget: rateCents >= input.targetCents };
}

export type TripCosts = {
  pickupKm: number;
  fuelPricePerLiterCents: number;
  litersPer100Km: number;
  maintenancePerKmCents: number;
  commissionPercent: number;
};

export function evaluateTrip(
  input: {
    fareCents: number;
    tripKm: number;
    totalMinutes: number;
    mode: RideMode;
    targetCents: number;
  } & TripCosts,
) {
  const values = [
    input.fareCents,
    input.tripKm,
    input.pickupKm,
    input.totalMinutes,
    input.fuelPricePerLiterCents,
    input.litersPer100Km,
    input.maintenancePerKmCents,
    input.commissionPercent,
    input.targetCents,
  ];
  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    return { ok: false as const, error: "divisor" as const };
  }
  if (
    !Number.isInteger(input.fareCents) ||
    !Number.isInteger(input.fuelPricePerLiterCents) ||
    !Number.isInteger(input.maintenancePerKmCents) ||
    !Number.isInteger(input.targetCents)
  ) {
    return { ok: false as const, error: "divisor" as const };
  }
  const distanceKm = input.tripKm + input.pickupKm;
  if (
    distanceKm <= 0 ||
    input.totalMinutes <= 0 ||
    input.fareCents <= 0 ||
    input.commissionPercent > 100
  ) {
    return { ok: false as const, error: "divisor" as const };
  }
  const fuelCents = Math.round(
    (distanceKm * input.litersPer100Km * input.fuelPricePerLiterCents) / 100,
  );
  const maintenanceCents = Math.round(distanceKm * input.maintenancePerKmCents);
  const commissionCents = Math.round((input.fareCents * input.commissionPercent) / 100);
  const profitCents = input.fareCents - fuelCents - maintenanceCents - commissionCents;
  const hourlyCents = Math.round((profitCents * 60) / input.totalMinutes);
  const perKmCents = Math.round(profitCents / distanceKm);
  const rateCents = input.mode === "per_hour" ? hourlyCents : perKmCents;
  return {
    ok: true as const,
    distanceKm,
    fuelCents,
    maintenanceCents,
    commissionCents,
    profitCents,
    hourlyCents,
    perKmCents,
    rateCents,
    meetsTarget: rateCents >= input.targetCents,
  };
}

const ZONE = "America/Argentina/Buenos_Aires";

function calendarToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function shiftDate(iso: string, days: number) {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

function documentTone(expiresOn: string, today: string) {
  if (expiresOn < today) return "vencido" as const;
  if (expiresOn <= shiftDate(today, 15)) return "por-vencer" as const;
  return "vigente" as const;
}

function calendarDay(iso: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function rentalDays(pickupAt: string, returnAt: string) {
  if (Date.parse(returnAt) <= Date.parse(pickupAt)) return 0;
  const start = Date.parse(`${calendarDay(pickupAt)}T00:00:00Z`);
  const end = Date.parse(`${calendarDay(returnAt)}T00:00:00Z`);
  return Math.max(1, Math.round((end - start) / 86_400_000));
}

export function quoteStay(input: {
  pickupAt: string;
  returnAt: string;
  dailyRateCents: number;
  coverageDailyCents: number;
  extrasDailyCents: number;
}) {
  const days = rentalDays(input.pickupAt, input.returnAt);
  if (days === 0) return { ok: false as const, error: "rango" as const };
  const daily = input.dailyRateCents + input.coverageDailyCents + input.extrasDailyCents;
  return { ok: true as const, days, totalCents: days * daily };
}

export function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return Date.parse(aStart) < Date.parse(bEnd) && Date.parse(aEnd) > Date.parse(bStart);
}

type PaymentStatus = "redirecting" | "succeeded" | "cancelled" | "failed";

export function createStore() {
  const drivers = {
    mora: {
      id: "mora",
      email: "mora@yolo.dev",
      name: "Mora Vega",
      status: "active" as const,
      balanceCents: 18_000_000,
      mileageKm: 420 as number | null,
      weekKmLimit: 1800,
      weekTrips: 6,
      weekTripGoal: 40,
      executiveName: "Luz Herrera",
      guaranteeCents: 80_000_000,
    },
    teo: {
      id: "teo",
      email: "teo@yolo.dev",
      name: "Teo Ruiz del Camino Largo de la Costa y del Valle Norte Sur",
      status: "active" as const,
      balanceCents: 0,
      mileageKm: null as number | null,
      weekKmLimit: 1800,
      weekTrips: 0,
      weekTripGoal: 40,
      executiveName: "Luz Herrera",
      guaranteeCents: 0,
    },
    ines: {
      id: "ines",
      email: "ines@yolo.dev",
      name: "Inés Paz",
      status: "blocked" as const,
      balanceCents: 5_000_000,
      mileageKm: 80 as number | null,
      weekKmLimit: 1800,
      weekTrips: 1,
      weekTripGoal: 40,
      executiveName: "Luz Herrera",
      guaranteeCents: 50_000_000,
    },
  };
  const payments = new Map<
    string,
    {
      id: string;
      driverId: string;
      amountCents: number;
      surchargeCents: number;
      installments: number;
      status: PaymentStatus;
      idempotencyKey: string | null;
    }
  >();
  const paymentKeys = new Map<string, string>();
  let paymentSeq = 1;
  const today = calendarToday();
  const ledger: {
    id: string;
    driverId: string;
    concept: string;
    amountCents: number;
    dueOn: string | null;
    postedOn: string;
    status: "pendiente" | "pagado";
  }[] = [
    {
      id: "mora-canon",
      driverId: "mora",
      concept: "Alquiler semanal",
      amountCents: 12_000_000,
      dueOn: shiftDate(today, 4),
      postedOn: shiftDate(today, -3),
      status: "pendiente",
    },
    {
      id: "mora-desc",
      driverId: "mora",
      concept: "Descuento comercial",
      amountCents: 2_000_000,
      dueOn: null,
      postedOn: shiftDate(today, -1),
      status: "pagado",
    },
    {
      id: "mora-mant",
      driverId: "mora",
      concept: "Alquiler semanal",
      amountCents: 6_000_000,
      dueOn: shiftDate(today, 21),
      postedOn: shiftDate(today, -12),
      status: "pendiente",
    },
    {
      id: "ines-canon",
      driverId: "ines",
      concept: "Alquiler semanal",
      amountCents: 5_000_000,
      dueOn: shiftDate(today, 2),
      postedOn: shiftDate(today, -2),
      status: "pendiente",
    },
  ];
  const vehicles = [
    {
      id: "mora-car",
      driverId: "mora",
      label: "Renault · Logan",
      plate: "AB 123 CD",
      imageUrl: "car:logan",
    },
    {
      id: "ines-car",
      driverId: "ines",
      label: "Fiat · Cronos",
      plate: "AC 456 EF",
      imageUrl: "car:cronos",
    },
  ];
  const documents = [
    {
      id: "mora-circ",
      vehicleId: "mora-car",
      kind: "circulation" as const,
      title: "VTV",
      fileTitle: null as string | null,
      referenceCode: "CIR-1008",
      expiresOn: shiftDate(today, 120) as string | null,
      sizeLabel: null as string | null,
    },
    {
      id: "mora-gnc",
      vehicleId: "mora-car",
      kind: "review" as const,
      title: "GNC",
      fileTitle: null as string | null,
      referenceCode: "GNC-220",
      expiresOn: shiftDate(today, 400) as string | null,
      sizeLabel: null as string | null,
    },
    {
      id: "mora-verde",
      vehicleId: "mora-car",
      kind: "card" as const,
      title: "Tarjeta verde",
      fileTitle: "Tarjeta verde",
      referenceCode: "TV-441",
      expiresOn: null as string | null,
      sizeLabel: "1,4 MB",
    },
    {
      id: "mora-ins",
      vehicleId: "mora-car",
      kind: "insurance" as const,
      title: "Seguro",
      fileTitle: "Póliza de seguro",
      referenceCode: "POL-2044",
      expiresOn: shiftDate(today, 6) as string | null,
      sizeLabel: "0,8 MB",
    },
  ];
  const branches = [
    {
      id: "norte",
      name: "Punto Norte",
      city: "Buenos Aires",
      address: "Plaza Italia",
      hours: "08:00 a 20:00",
      latitude: -34.5818,
      longitude: -58.4206,
    },
    {
      id: "centro",
      name: "Paseo Centro",
      city: "Buenos Aires",
      address: "Obelisco",
      hours: "10:00 a 21:00",
      latitude: -34.6037,
      longitude: -58.3816,
    },
    {
      id: "sur",
      name: "Punto Sur",
      city: "Buenos Aires",
      address: "Parque Lezama",
      hours: "08:00 a 22:00",
      latitude: -34.6285,
      longitude: -58.3696,
    },
    {
      id: "oeste",
      name: "Punto Oeste",
      city: "Buenos Aires",
      address: "Parque Centenario",
      hours: "09:00 a 20:00",
      latitude: -34.6067,
      longitude: -58.4354,
    },
  ];
  const categories = [
    {
      id: "compacto",
      name: "Fiat Cronos Drive 1.3",
      group: "Sedán",
      seats: 5,
      bags: 2,
      doors: 4,
      transmission: "manual" as const,
      features: ["Carplay/Android Auto", "Telepase"],
      dailyRateCents: 4_500_000,
      units: 3,
      imageUrl: "car:cronos",
    },
    {
      id: "familiar",
      name: "Volkswagen Taos Highline",
      group: "SUV Volkswagen",
      seats: 5,
      bags: 3,
      doors: 4,
      transmission: "automatic" as const,
      features: ["Carplay/Android Auto", "Telepase"],
      dailyRateCents: 6_200_000,
      units: 2,
      imageUrl: "car:taos",
    },
    {
      id: "suv",
      name: "Toyota SW4 4x4",
      group: "SUV Premium",
      seats: 5,
      bags: 4,
      doors: 5,
      transmission: "automatic" as const,
      features: ["Carplay/Android Auto", "Telepase"],
      dailyRateCents: 7_800_000,
      units: 2,
      imageUrl: "car:sw4",
    },
    {
      id: "unico",
      name: "Volkswagen Amarok Comfortline V6",
      group: "Pickup",
      seats: 5,
      bags: 5,
      doors: 4,
      transmission: "automatic" as const,
      features: ["Carplay/Android Auto", "Telepase"],
      dailyRateCents: 8_000_000,
      units: 1,
      imageUrl: "car:amarok",
    },
    {
      id: "ranger",
      name: "Ford Ranger XLS V6 4x4",
      group: "Pickup",
      seats: 5,
      bags: 5,
      doors: 4,
      transmission: "automatic" as const,
      features: ["Carplay/Android Auto", "Telepase"],
      dailyRateCents: 8_400_000,
      units: 2,
      imageUrl: "car:ranger",
    },
  ];
  const coverages = [
    {
      id: "basica",
      name: "Básica",
      deductibleCents: 80_000_000,
      dailyFeeCents: 0,
      summary: "Cubre daños con un deducible alto.",
    },
    {
      id: "amplia",
      name: "Amplia",
      deductibleCents: 20_000_000,
      dailyFeeCents: 450_000,
      summary: "Baja el deducible y suma un cargo por día.",
    },
    {
      id: "premium",
      name: "Premium",
      deductibleCents: 0,
      dailyFeeCents: 900_000,
      summary: "Máxima protección. Ante un daño, el deducible del primer evento es cero.",
    },
  ];
  const extras = [
    {
      id: "conductor",
      name: "Conductor adicional",
      dailyFeeCents: 350_000,
      note: "Otra persona habilitada para manejar.",
    },
    { id: "silla", name: "Silla", dailyFeeCents: 150_000, note: "Se confirma al retirar el auto." },
    {
      id: "mascota",
      name: "Mascota",
      dailyFeeCents: 0,
      note: "Podés viajar con una mascota. Se confirma al retirar.",
    },
  ];
  const quotes = new Map<
    string,
    {
      id: string;
      categoryId: string;
      pickupAt: string;
      returnAt: string;
      coverageDailyCents: number;
      extrasDailyCents: number;
      quotedAt: string;
      days: number;
      totalCents: number;
    }
  >();
  let quoteSeq = 1;
  const quoteTtlMs = 15 * 60 * 1000;
  const reservations: {
    id: string;
    categoryId: string;
    pickupAt: string;
    returnAt: string;
    status: "confirmed" | "cancelled";
    totalCents: number;
    holderName: string;
    holderEmail: string;
    pickupBranchId: string;
    returnBranchId: string;
    paymentMethod?: "tarjeta" | "transferencia" | "efectivo";
  }[] = [
    {
      id: "seed-unico",
      categoryId: "unico",
      pickupAt: "2026-12-05T13:00:00.000Z",
      returnAt: "2026-12-07T13:00:00.000Z",
      status: "confirmed",
      totalCents: 16_000_000,
      holderName: "Ada Ríos",
      holderEmail: "ada@yolo.dev",
      pickupBranchId: "norte",
      returnBranchId: "norte",
    },
  ];
  const smartUsers: {
    id: string;
    email: string;
    name: string;
    password: string;
    verified: boolean;
    target: { mode: RideMode; amountCents: number } | null;
  }[] = [
    {
      id: "lina",
      email: "lina@yolo.dev",
      name: "Lina Sol",
      password: "papel-123",
      verified: true,
      target: null,
    },
    {
      id: "nora",
      email: "nora@yolo.dev",
      name: "Nora Paz",
      password: "papel-123",
      verified: true,
      target: { mode: "per_hour", amountCents: 1_500_000 },
    },
  ];
  const smartDecisions: {
    id: string;
    userId: string;
    minutes: number;
    kilometers: number;
    fareCents: number;
    mode: RideMode;
    targetCents: number;
    rateCents: number;
    meetsTarget: boolean;
    closedAt: string | null;
    pickupKm?: number;
    distanceKm?: number;
    fuelCents?: number;
    maintenanceCents?: number;
    commissionCents?: number;
    profitCents?: number;
    hourlyCents?: number;
    perKmCents?: number;
  }[] = [
    {
      id: "nora-1",
      userId: "nora",
      minutes: 60,
      kilometers: 12,
      fareCents: 2_000_000,
      mode: "per_hour",
      targetCents: 1_500_000,
      rateCents: 2_000_000,
      meetsTarget: true,
      closedAt: null,
    },
  ];

  return {
    drivers,
    branches,
    categories,
    coverages,
    extras,
    reservations,
    signIn(email: string, password: string) {
      const driver = Object.values(drivers).find(
        (item) => item.email === email.trim().toLowerCase(),
      );
      if (!driver || password !== "papel-123")
        return { ok: false as const, error: "credencial" as const };
      if (driver.status === "blocked") return { ok: false as const, error: "bloqueada" as const };
      return { ok: true as const, driver };
    },
    startPayment(
      driverId: string,
      installments: number,
      amountCents?: number,
      idempotencyKey?: string,
    ) {
      const driver = Object.values(drivers).find((item) => item.id === driverId);
      if (!driver) throw new Error("chofer");
      const key = idempotencyKey?.trim() || null;
      if (key) {
        const existingId = paymentKeys.get(`${driverId}:${key}`);
        const existing = existingId ? payments.get(existingId) : undefined;
        if (existing) return { ok: true as const, payment: existing };
      }
      if (driver.status === "blocked") return { ok: false as const, error: "bloqueada" as const };
      if (driver.balanceCents <= 0) return { ok: false as const, error: "sin-saldo" as const };
      const amount = amountCents ?? driver.balanceCents;
      if (!Number.isInteger(amount) || amount < 10_000 || amount > driver.balanceCents)
        return { ok: false as const, error: "monto" as const };
      const plan = quoteInstallments(amount).find((item) => item.installments === installments);
      if (!plan) throw new Error("cuotas");
      const payment = {
        id: `pay-${paymentSeq++}`,
        driverId,
        amountCents: amount,
        surchargeCents: plan.surchargeCents,
        installments,
        status: "redirecting" as const,
        idempotencyKey: key,
      };
      payments.set(payment.id, payment);
      if (key) paymentKeys.set(`${driverId}:${key}`, payment.id);
      return { ok: true as const, payment };
    },
    completePayment(id: string, outcome: Exclude<PaymentStatus, "redirecting">) {
      const payment = payments.get(id);
      if (!payment) throw new Error("pago");
      if (payment.status !== "redirecting") return payment;
      payment.status = outcome;
      if (outcome === "succeeded") {
        const driver = Object.values(drivers).find((item) => item.id === payment.driverId);
        if (!driver) throw new Error("chofer");
        driver.balanceCents -= payment.amountCents;
        ledger.unshift({
          id: `${payment.id}-mov`,
          driverId: payment.driverId,
          concept: "Pago registrado",
          amountCents: -payment.amountCents,
          dueOn: null,
          postedOn: today,
          status: "pagado",
        });
      }
      return payment;
    },
    listLedger(driverId: string) {
      const limit = shiftDate(today, 7);
      return ledger
        .filter((item) => item.driverId === driverId)
        .map((item) => ({
          ...item,
          dueSoon: item.dueOn !== null && item.dueOn >= today && item.dueOn <= limit,
        }));
    },
    getVehicle(driverId: string) {
      return vehicles.find((item) => item.driverId === driverId) ?? null;
    },
    listDocuments(driverId: string) {
      const vehicle = vehicles.find((item) => item.driverId === driverId);
      if (!vehicle) return [];
      return documents
        .filter((item) => item.vehicleId === vehicle.id)
        .map((item) => ({
          ...item,
          tone: item.expiresOn ? documentTone(item.expiresOn, today) : ("sin-fecha" as const),
        }));
    },
    search(pickupAt: string, returnAt: string) {
      if (rentalDays(pickupAt, returnAt) === 0)
        return { ok: false as const, error: "rango" as const };
      return {
        ok: true as const,
        categories: categories.map((category) => {
          const taken = reservations.filter(
            (item) =>
              item.status === "confirmed" &&
              item.categoryId === category.id &&
              rangesOverlap(item.pickupAt, item.returnAt, pickupAt, returnAt),
          ).length;
          return { ...category, available: category.units - taken };
        }),
      };
    },
    issueQuote(
      input: {
        categoryId: string;
        pickupAt: string;
        returnAt: string;
        coverageDailyCents: number;
        extrasDailyCents: number;
      },
      now = Date.now(),
    ) {
      const category = categories.find((item) => item.id === input.categoryId);
      if (!category) return { ok: false as const, error: "categoria" as const };
      const stay = quoteStay({ ...input, dailyRateCents: category.dailyRateCents });
      if (!stay.ok) return stay;
      const quote = {
        id: `quo-${quoteSeq++}`,
        categoryId: input.categoryId,
        pickupAt: input.pickupAt,
        returnAt: input.returnAt,
        coverageDailyCents: input.coverageDailyCents,
        extrasDailyCents: input.extrasDailyCents,
        quotedAt: new Date(now).toISOString(),
        days: stay.days,
        totalCents: stay.totalCents,
      };
      quotes.set(quote.id, quote);
      return { ok: true as const, quote };
    },
    createReservation(input: {
      categoryId: string;
      pickupAt: string;
      returnAt: string;
      coverageDailyCents: number;
      extrasDailyCents: number;
      holderName?: string;
      holderEmail?: string;
      pickupBranchId?: string;
      returnBranchId?: string;
      quoteId?: string;
      now?: number;
      paymentMethod?: "tarjeta" | "transferencia" | "efectivo";
    }) {
      const category = categories.find((item) => item.id === input.categoryId);
      if (!category) return { ok: false as const, error: "categoria" as const };
      if (input.quoteId) {
        const saved = quotes.get(input.quoteId);
        const now = input.now ?? Date.now();
        const expired = !saved || now - Date.parse(saved.quotedAt) >= quoteTtlMs;
        const mismatch =
          saved &&
          (saved.categoryId !== input.categoryId ||
            saved.pickupAt !== input.pickupAt ||
            saved.returnAt !== input.returnAt);
        if (expired || mismatch) return { ok: false as const, error: "cotizacion" as const };
      }
      const quote = quoteStay({ ...input, dailyRateCents: category.dailyRateCents });
      if (!quote.ok) return quote;
      const taken = reservations.filter(
        (item) =>
          item.status === "confirmed" &&
          item.categoryId === input.categoryId &&
          rangesOverlap(item.pickupAt, item.returnAt, input.pickupAt, input.returnAt),
      ).length;
      if (taken >= category.units) return { ok: false as const, error: "stock" as const };
      const reservation = {
        id: `res-${reservations.length + 1}`,
        categoryId: input.categoryId,
        pickupAt: input.pickupAt,
        returnAt: input.returnAt,
        status: "confirmed" as const,
        totalCents: quote.totalCents,
        holderName: input.holderName ?? "Titular",
        holderEmail: input.holderEmail ?? "",
        pickupBranchId: input.pickupBranchId ?? "norte",
        returnBranchId: input.returnBranchId ?? "norte",
        paymentMethod: input.paymentMethod,
      };
      reservations.push(reservation);
      return { ok: true as const, reservation };
    },
    cancelReservation(id: string) {
      const reservation = reservations.find((item) => item.id === id);
      if (!reservation) return { ok: false as const, error: "reserva" as const };
      reservation.status = "cancelled";
      return { ok: true as const, reservation };
    },
    smartUsers,
    smartDecisions,
    smartSignUp(input: { name: string; email: string; password: string }) {
      const email = input.email.trim().toLowerCase();
      if (smartUsers.some((item) => item.email === email))
        return { ok: false as const, error: "existente" as const };
      const user = {
        id: `smart-${smartUsers.length + 1}`,
        email,
        name: input.name.trim(),
        password: input.password,
        verified: false,
        target: null,
      };
      smartUsers.push(user);
      return { ok: true as const, user };
    },
    smartVerify(email: string, code: string) {
      const user = smartUsers.find((item) => item.email === email.trim().toLowerCase());
      if (!user) return { ok: false as const, error: "cuenta" as const };
      if (code.trim() !== "4821") return { ok: false as const, error: "codigo" as const };
      user.verified = true;
      return { ok: true as const, user };
    },
    smartSignIn(email: string, password: string) {
      const user = smartUsers.find((item) => item.email === email.trim().toLowerCase());
      if (!user || user.password !== password)
        return { ok: false as const, error: "credencial" as const };
      if (!user.verified) return { ok: false as const, error: "pendiente" as const };
      return { ok: true as const, user };
    },
    smartSetTarget(userId: string, target: { mode: RideMode; amountCents: number }) {
      const user = smartUsers.find((item) => item.id === userId);
      if (!user) return { ok: false as const, error: "cuenta" as const };
      user.target = target;
      return { ok: true as const, target };
    },
    smartQuote(
      userId: string,
      input: { minutes: number; kilometers: number; fareCents: number; costs?: TripCosts },
    ) {
      const user = smartUsers.find((item) => item.id === userId);
      if (!user?.target) return { ok: false as const, error: "meta" as const };
      const base = {
        id: `dec-${smartDecisions.length + 1}`,
        userId,
        minutes: input.minutes,
        kilometers: input.kilometers,
        fareCents: input.fareCents,
        mode: user.target.mode,
        targetCents: user.target.amountCents,
        closedAt: null as string | null,
      };
      if (input.costs) {
        const result = evaluateTrip({
          fareCents: input.fareCents,
          tripKm: input.kilometers,
          totalMinutes: input.minutes,
          mode: user.target.mode,
          targetCents: user.target.amountCents,
          ...input.costs,
        });
        if (!result.ok) return result;
        const decision = {
          ...base,
          rateCents: result.rateCents,
          meetsTarget: result.meetsTarget,
          pickupKm: input.costs.pickupKm,
          distanceKm: result.distanceKm,
          fuelCents: result.fuelCents,
          maintenanceCents: result.maintenanceCents,
          commissionCents: result.commissionCents,
          profitCents: result.profitCents,
          hourlyCents: result.hourlyCents,
          perKmCents: result.perKmCents,
        };
        smartDecisions.unshift(decision);
        return { ok: true as const, decision };
      }
      const result = quoteRide({
        minutes: input.minutes,
        kilometers: input.kilometers,
        fareCents: input.fareCents,
        mode: user.target.mode,
        targetCents: user.target.amountCents,
      });
      if (!result.ok) return result;
      const decision = { ...base, rateCents: result.rateCents, meetsTarget: result.meetsTarget };
      smartDecisions.unshift(decision);
      return { ok: true as const, decision };
    },
    smartList(userId: string) {
      return smartDecisions.filter((item) => item.userId === userId);
    },
    smartClose(userId: string, decisionId: string) {
      const decision = smartDecisions.find(
        (item) => item.id === decisionId && item.userId === userId,
      );
      if (!decision) return { ok: false as const, error: "decision" as const };
      if (!decision.closedAt) decision.closedAt = new Date().toISOString();
      return { ok: true as const, decision };
    },
  };
}
