import assert from "node:assert/strict";
import { createStore, evaluateTrip, quoteInstallments, quoteRide, quoteStay } from "./index";

test("el ingreso reconoce la semilla, la clave mal escrita y la cuenta bloqueada", () => {
  const store = createStore();
  const ok = store.signIn("mora@yolo.dev", "papel-123");
  assert.equal(ok.ok && ok.driver.id, "mora");
  assert.equal(store.signIn("mora@yolo.dev", "otra").ok, false);
  const blocked = store.signIn("ines@yolo.dev", "papel-123");
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.equal(blocked.error, "bloqueada");
});

test("las cuotas suman el recargo y el total", () => {
  const [one, two] = quoteInstallments(10_000);
  assert.equal(one.surchargeCents, 0);
  assert.equal(one.totalCents, 10_000);
  assert.equal(two.surchargeCents, 500);
  assert.equal(two.totalCents, 10_500);
});

test("el saldo baja una sola vez y solo si el pago resulta", () => {
  const store = createStore();
  const started = store.startPayment("mora", 1);
  assert.equal(started.ok, true);
  if (!started.ok) return;
  store.completePayment(started.payment.id, "succeeded");
  store.completePayment(started.payment.id, "succeeded");
  assert.equal(store.drivers.mora.balanceCents, 0);

  const again = createStore();
  const cancelled = again.startPayment("mora", 2);
  assert.equal(cancelled.ok, true);
  if (!cancelled.ok) return;
  again.completePayment(cancelled.payment.id, "cancelled");
  assert.equal(again.drivers.mora.balanceCents, 18_000_000);
  assert.equal(again.startPayment("ines", 1).ok, false);
});

test("la cuenta marca lo que vence pronto y el auto trae documentos", () => {
  const store = createStore();
  const mora = store.listLedger("mora");
  assert.equal(mora.find((item) => item.id === "mora-canon")?.dueSoon, true);
  assert.equal(mora.find((item) => item.id === "mora-mant")?.dueSoon, false);
  assert.equal(store.listLedger("teo").length, 0);
  assert.equal(store.getVehicle("teo"), null);
  const docs = store.listDocuments("mora");
  assert.equal(docs.find((item) => item.kind === "circulation")?.tone, "vigente");
  assert.equal(docs.find((item) => item.kind === "insurance")?.tone, "por-vencer");
  assert.equal(store.drivers.teo.mileageKm, null);
});

test("el alta de Smart rechaza el código mal escrito y guarda el veredicto", () => {
  const store = createStore();
  assert.equal(store.smartSignIn("lina@yolo.dev", "papel-123").ok, true);
  assert.equal(store.smartList("lina").length, 0);
  assert.equal(store.smartList("nora").length, 1);
  const signup = store.smartSignUp({
    name: "Río Sol",
    email: "rio@yolo.dev",
    password: "papel-123",
  });
  assert.equal(signup.ok, true);
  assert.equal(store.smartSignIn("rio@yolo.dev", "papel-123").ok, false);
  assert.equal(store.smartVerify("rio@yolo.dev", "0000").ok, false);
  const verified = store.smartVerify("rio@yolo.dev", "4821");
  assert.equal(verified.ok, true);
  if (!verified.ok) return;
  store.smartSetTarget(verified.user.id, { mode: "per_hour", amountCents: 1_000_000 });
  const quote = store.smartQuote(verified.user.id, {
    minutes: 60,
    kilometers: 10,
    fareCents: 2_000_000,
  });
  assert.equal(quote.ok && quote.decision.meetsTarget, true);
  assert.equal(store.smartList(verified.user.id).length, 1);
  const closed = store.smartClose("nora", "nora-1");
  assert.equal(closed.ok && typeof closed.decision.closedAt === "string", true);
  assert.equal(store.smartClose("lina", "nora-1").ok, false);
});

test("el veredicto rechaza el divisor cero y compara contra la meta", () => {
  assert.deepEqual(
    quoteRide({ minutes: 0, kilometers: 10, fareCents: 10_000, mode: "per_hour", targetCents: 1 }),
    { ok: false, error: "divisor" },
  );
  const hour = quoteRide({
    minutes: 60,
    kilometers: 10,
    fareCents: 10_000,
    mode: "per_hour",
    targetCents: 10_000,
  });
  assert.equal(hour.ok && hour.rateCents, 10_000);
  assert.equal(hour.ok && hour.meetsTarget, true);
  const km = quoteRide({
    minutes: 60,
    kilometers: 10,
    fareCents: 10_000,
    mode: "per_km",
    targetCents: 1_001,
  });
  assert.equal(km.ok && km.rateCents, 1_000);
  assert.equal(km.ok && km.meetsTarget, false);
});

test("la ganancia neta del ejemplo no alcanza la meta, y sin costos coincide con la tarifa simple", () => {
  const sample = evaluateTrip({
    fareCents: 850_000,
    tripKm: 12,
    pickupKm: 3,
    totalMinutes: 30,
    fuelPricePerLiterCents: 160_000,
    litersPer100Km: 8,
    maintenancePerKmCents: 8_000,
    commissionPercent: 20,
    targetCents: 800_000,
    mode: "per_hour",
  });
  assert.equal(sample.ok, true);
  if (!sample.ok) return;
  assert.equal(sample.distanceKm, 15);
  assert.equal(sample.fuelCents, 192_000);
  assert.equal(sample.maintenanceCents, 120_000);
  assert.equal(sample.commissionCents, 170_000);
  assert.equal(sample.profitCents, 368_000);
  assert.equal(sample.hourlyCents, 736_000);
  assert.equal(sample.perKmCents, 24_533);
  assert.equal(sample.meetsTarget, false);

  const plain = evaluateTrip({
    fareCents: 10_000,
    tripKm: 10,
    pickupKm: 0,
    totalMinutes: 60,
    fuelPricePerLiterCents: 0,
    litersPer100Km: 0,
    maintenancePerKmCents: 0,
    commissionPercent: 0,
    targetCents: 10_000,
    mode: "per_hour",
  });
  const ride = quoteRide({
    minutes: 60,
    kilometers: 10,
    fareCents: 10_000,
    mode: "per_hour",
    targetCents: 10_000,
  });
  assert.equal(plain.ok && ride.ok && plain.rateCents, ride.ok ? ride.rateCents : 0);
  assert.equal(plain.ok && plain.meetsTarget, true);
  assert.equal(
    evaluateTrip({
      ...{
        fareCents: 10_000,
        tripKm: 0,
        pickupKm: 0,
        totalMinutes: 30,
        fuelPricePerLiterCents: 0,
        litersPer100Km: 0,
        maintenancePerKmCents: 0,
        commissionPercent: 0,
        targetCents: 1,
        mode: "per_hour" as const,
      },
    }).ok,
    false,
  );
});

test("la misma clave de pago no abre otro intento ni descuenta dos veces", () => {
  const store = createStore();
  const first = store.startPayment("mora", 1, undefined, "clave-1");
  const second = store.startPayment("mora", 3, 10_000, "clave-1");
  const other = store.startPayment("mora", 1, 10_000, "clave-2");
  assert.equal(first.ok && second.ok && first.payment.id, second.ok ? second.payment.id : "");
  assert.equal(other.ok && first.ok && other.payment.id !== first.payment.id, true);
  if (!first.ok) return;
  store.completePayment(first.payment.id, "succeeded");
  store.completePayment(first.payment.id, "succeeded");
  assert.equal(store.drivers.mora.balanceCents, 0);
});

test("la cotización de Go vence a los 15 minutos y no crea la reserva", () => {
  const store = createStore();
  const before = store.reservations.length;
  const quotedAt = Date.parse("2026-12-01T12:00:00.000Z");
  const issued = store.issueQuote(
    {
      categoryId: "compacto",
      pickupAt: "2026-12-10T13:00:00.000Z",
      returnAt: "2026-12-12T13:00:00.000Z",
      coverageDailyCents: 0,
      extrasDailyCents: 0,
    },
    quotedAt,
  );
  assert.equal(issued.ok, true);
  if (!issued.ok) return;
  const input = {
    categoryId: "compacto",
    pickupAt: "2026-12-10T13:00:00.000Z",
    returnAt: "2026-12-12T13:00:00.000Z",
    coverageDailyCents: 0,
    extrasDailyCents: 0,
    quoteId: issued.quote.id,
  };
  const late = store.createReservation({ ...input, now: quotedAt + 15 * 60 * 1000 });
  assert.equal(late.ok, false);
  if (!late.ok) assert.equal(late.error, "cotizacion");
  assert.equal(store.reservations.length, before);
  const fresh = store.createReservation({ ...input, now: quotedAt + 14 * 60 * 1000 });
  assert.equal(fresh.ok, true);
});

test("Go ofrece base, plus y premium, y premium duplica el cargo de plus", () => {
  const store = createStore();
  assert.deepEqual(
    store.coverages.map((item) => item.id),
    ["basica", "amplia", "premium"],
  );
  const plus = store.coverages.find((item) => item.id === "amplia");
  const premium = store.coverages.find((item) => item.id === "premium");
  assert.ok(plus);
  assert.ok(premium);
  assert.equal(premium.dailyFeeCents, plus.dailyFeeCents * 2);
  assert.equal(premium?.deductibleCents, 0);
  assert.equal(store.coverages[0]?.dailyFeeCents, 0);
});

test("la reserva calcula días en Argentina, cobra el desglose y frena el stock", () => {
  const stay = quoteStay({
    pickupAt: "2026-12-10T15:00:00.000Z",
    returnAt: "2026-12-12T15:00:00.000Z",
    dailyRateCents: 4_500_000,
    coverageDailyCents: 500_000,
    extrasDailyCents: 0,
  });
  assert.equal(stay.ok && stay.days, 2);
  assert.equal(stay.ok && stay.totalCents, 10_000_000);
  assert.equal(
    quoteStay({
      pickupAt: "2026-12-12T15:00:00.000Z",
      returnAt: "2026-12-10T15:00:00.000Z",
      dailyRateCents: 1,
      coverageDailyCents: 0,
      extrasDailyCents: 0,
    }).ok,
    false,
  );

  const store = createStore();
  const clash = store.createReservation({
    categoryId: "unico",
    pickupAt: "2026-12-06T13:00:00.000Z",
    returnAt: "2026-12-08T13:00:00.000Z",
    coverageDailyCents: 0,
    extrasDailyCents: 0,
  });
  assert.equal(clash.ok, false);
  const free = store.createReservation({
    categoryId: "compacto",
    pickupAt: "2026-12-06T13:00:00.000Z",
    returnAt: "2026-12-08T13:00:00.000Z",
    coverageDailyCents: 0,
    extrasDailyCents: 0,
  });
  assert.equal(free.ok, true);

  const found = store.search("2026-12-06T13:00:00.000Z", "2026-12-08T13:00:00.000Z");
  assert.equal(found.ok, true);
  if (found.ok) {
    assert.equal(found.categories.find((item) => item.id === "unico")?.available, 0);
    assert.equal(found.categories.find((item) => item.id === "familiar")?.available, 2);
  }
  assert.equal(store.search("2026-12-08T13:00:00.000Z", "2026-12-06T13:00:00.000Z").ok, false);
  if (free.ok) {
    store.cancelReservation(free.reservation.id);
    assert.equal(free.reservation.status, "cancelled");
  }
});
