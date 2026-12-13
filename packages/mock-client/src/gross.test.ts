import assert from "node:assert/strict";
import {
  evaluateGross,
  nextRecommendation,
  parseOfferLayout,
  parseOfferLines,
  type OcrBox,
} from "./gross";

const target = { includePickup: true, targetCents: 45_000, mode: "per_km" as const };

function placed(text: string, top: number, left: number, width: number): OcrBox {
  return { text, left, top, right: left + width, bottom: top + 28 };
}

function lines(tag: string, fare: string, pickup: string, trip: string, extra = false) {
  const result = [`OFERTA DEMO ${tag}`, `Tarifa ${fare}`, `Recogida ${pickup}`, `Viaje ${trip}`];
  if (extra) result.push("Ganancia del día $ 35.000");
  return result;
}

test("los siete escenarios de la página de prueba", () => {
  const cases = [
    {
      lines: lines("A", "$ 6.000", "5 min · 2 km", "25 min · 10 km"),
      state: "cumple",
      perKm: 50_000,
      perHour: 1_200_000,
    },
    {
      lines: lines("B", "$ 3.600", "5 min · 2 km", "25 min · 10 km"),
      state: "debajo",
      perKm: 30_000,
      perHour: 720_000,
    },
    {
      lines: lines("C", "$ 5.400", "5 min · 2 km", "25 min · 10 km"),
      state: "cumple",
      perKm: 45_000,
      perHour: 1_080_000,
    },
    { lines: lines("D", "$ 6.000", "5 min · 2 km", "25 min · — km"), state: "incompleta" },
    {
      lines: lines("E", "$ 4.200", "5 min · 2 km", "25 min · 10 km", true),
      state: "debajo",
      perKm: 35_000,
      perHour: 840_000,
    },
    {
      lines: lines("F", "$ 4.500,00", "4 min · 1,5 km", "16 min · 6 km"),
      state: "cumple",
      perKm: 60_000,
      perHour: 1_350_000,
    },
    { lines: ["Esperando una oferta"], state: "oculta" },
  ] as const;
  for (const item of cases) {
    const verdict = evaluateGross(parseOfferLines([...item.lines]), target);
    assert.equal(verdict.state, item.state, item.lines.join(" | "));
    if (verdict.state === "cumple" || verdict.state === "debajo") {
      assert.equal(verdict.perKmCents, "perKm" in item ? item.perKm : 0);
      assert.equal(verdict.perHourCents, "perHour" in item ? item.perHour : 0);
    }
  }
});

test("cambiar la tarifa de A a 7200 no usa un resultado precargado", () => {
  const verdict = evaluateGross(
    parseOfferLines([
      "Viaje de prueba",
      ...lines("A", "$ 7.200", "5 min · 2 km", "25 min · 10 km"),
    ]),
    target,
  );
  assert.equal(verdict.state, "cumple");
  if (verdict.state === "cumple") {
    assert.equal(verdict.perKmCents, 60_000);
    assert.equal(verdict.perHourCents, 1_440_000);
  }
});

test("cero explicito se suma y el guion es un dato ausente", () => {
  const zero = parseOfferLines(lines("A", "$ 6.000", "0 min · 0 km", "25 min · 10 km"));
  assert.equal(zero.pickupMeters, 0);
  assert.equal(zero.pickupSeconds, 0);
  const missing = parseOfferLines(lines("D", "$ 6.000", "5 min · 2 km", "25 min · — km"));
  assert.equal(missing.present, true);
  assert.equal(missing.tripMeters, null);
  assert.equal(missing.tripSeconds, 25 * 60);
});

test("etiqueta y valor en la misma fila de la tarjeta se leen juntos", () => {
  const card = [
    placed("Viaje de prueba", 0, 0, 180),
    placed("OFERTA DEMO A", 80, 0, 180),
    placed("Tarifa", 130, 0, 120),
    placed("$ 6.000", 130, 240, 140),
    placed("Recogida", 190, 0, 120),
    placed("5 min · 2 km", 190, 240, 160),
    placed("Viaje", 250, 0, 80),
    placed("25 min · 10 km", 250, 240, 170),
    placed("Ganancia del día $ 35.000", 310, 0, 280),
    placed("A · Oferta inicial", 370, 0, 200),
  ];
  const verdict = evaluateGross(parseOfferLayout(card), target);
  assert.equal(verdict.state, "cumple");
  if (verdict.state === "cumple") {
    assert.equal(verdict.perKmCents, 50_000);
    assert.equal(verdict.perHourCents, 1_200_000);
    assert.equal(verdict.totalMeters, 12_000);
    assert.equal(verdict.totalSeconds, 1_800);
  }
});

test("un total ya expresado no vuelve a sumar la recogida", () => {
  const verdict = evaluateGross(
    parseOfferLines([
      "OFERTA DEMO T",
      "Tarifa $ 6.000",
      "Recogida 5 min · 2 km",
      "Viaje 25 min · 10 km",
      "Total 40 min · 15 km",
    ]),
    target,
  );
  assert.equal(verdict.state, "debajo");
  if (verdict.state === "debajo") {
    assert.equal(verdict.totalMeters, 15_000);
    assert.equal(verdict.totalSeconds, 2_400);
    assert.equal(verdict.perKmCents, 40_000);
  }
});

test("una recomendacion espera dos lecturas iguales y otra sesion descarta la anterior", () => {
  let state = { session: 1, key: null as string | null, count: 0 };
  let step = nextRecommendation(state, 1, "600000:12000:1800");
  assert.equal(step.emit, false);
  step = nextRecommendation(step.state, 1, "600000:12000:1800");
  assert.equal(step.emit, true);
  step = nextRecommendation(step.state, 1, "600000:12000:1800");
  assert.equal(step.emit, false);
  step = nextRecommendation(step.state, 2, "600000:12000:1800");
  assert.equal(step.emit, false);
  step = nextRecommendation(step.state, 2, null);
  assert.equal(step.emit, true);
  assert.equal(step.state.key, null);
});
