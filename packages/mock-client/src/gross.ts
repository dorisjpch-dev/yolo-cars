export type GrossMode = "per_km" | "per_hour";

export type ParsedOffer = {
  present: boolean;
  fareCents: number | null;
  pickupMeters: number | null;
  tripMeters: number | null;
  pickupSeconds: number | null;
  tripSeconds: number | null;
};

export type GrossVerdict =
  | { state: "oculta" }
  | { state: "incompleta" }
  | {
      state: "cumple" | "debajo";
      perKmCents: number;
      perHourCents: number;
      totalMeters: number;
      totalSeconds: number;
    };

export type OcrBox = {
  text: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
};

const emptyOffer: ParsedOffer = {
  present: false,
  fareCents: null,
  pickupMeters: null,
  tripMeters: null,
  pickupSeconds: null,
  tripSeconds: null,
};

export function parseOfferLines(lines: string[]): ParsedOffer {
  return parseOfferLayout(
    lines.map((text, index) => ({
      text,
      left: 0,
      top: index * 100,
      right: 1000,
      bottom: index * 100 + 36,
    })),
  );
}

export function parseOfferLayout(boxes: OcrBox[]): ParsedOffer {
  const usable = boxes
    .map((box) => ({ ...box, text: box.text.trim() }))
    .filter((box) => box.text && !/ganancia del día/i.test(box.text))
    .sort((a, b) => a.top - b.top || a.left - b.left);
  const present = usable.some(
    (box) => /oferta demo/i.test(box.text) || /\btarifa\b/i.test(box.text),
  );
  if (!present) return emptyOffer;
  const claimed = new Set<OcrBox>();
  const fareText = takeField(usable, "tarifa", claimed);
  const pickupText = takeField(usable, "recogida", claimed);
  const tripText = takeField(usable, "viaje", claimed);
  const fareCents = fareText ? moneyCents(fareText) : null;
  const total = usable.find((box) => /\btotal(?:es)?\b/i.test(box.text) && spanLike(box.text));
  if (total) {
    const span = durationAndDistance(total.text);
    return {
      present: true,
      fareCents,
      pickupMeters: 0,
      tripMeters: span.meters,
      pickupSeconds: 0,
      tripSeconds: span.seconds,
    };
  }
  const pickup = pickupText ? durationAndDistance(pickupText) : { seconds: null, meters: null };
  const trip = tripText ? durationAndDistance(tripText) : { seconds: null, meters: null };
  return {
    present: true,
    fareCents,
    pickupMeters: pickup.meters,
    tripMeters: trip.meters,
    pickupSeconds: pickup.seconds,
    tripSeconds: trip.seconds,
  };
}

export function evaluateGross(
  offer: ParsedOffer,
  input: { includePickup: boolean; targetCents: number; mode: GrossMode },
): GrossVerdict {
  if (!offer.present) return { state: "oculta" };
  const meters = sumParts(offer.pickupMeters, offer.tripMeters, input.includePickup);
  const seconds = sumParts(offer.pickupSeconds, offer.tripSeconds, input.includePickup);
  if (
    offer.fareCents === null ||
    offer.fareCents <= 0 ||
    meters === null ||
    seconds === null ||
    meters <= 0 ||
    seconds <= 0 ||
    input.targetCents < 0
  ) {
    return { state: "incompleta" };
  }
  const meets =
    input.mode === "per_km"
      ? offer.fareCents * 1000 >= input.targetCents * meters
      : offer.fareCents * 3600 >= input.targetCents * seconds;
  return {
    state: meets ? "cumple" : "debajo",
    perKmCents: Math.round((offer.fareCents * 1000) / meters),
    perHourCents: Math.round((offer.fareCents * 3600) / seconds),
    totalMeters: meters,
    totalSeconds: seconds,
  };
}

export type StableState = { session: number; key: string | null; count: number };

export function nextRecommendation(
  state: StableState,
  session: number,
  key: string | null,
): { state: StableState; emit: boolean } {
  if (session !== state.session || key === null) {
    return { state: { session, key: null, count: 0 }, emit: key === null };
  }
  if (key === state.key) {
    const count = state.count + 1;
    return { state: { session, key, count }, emit: count === 2 };
  }
  return { state: { session, key, count: 1 }, emit: false };
}

type FieldKind = "tarifa" | "recogida" | "viaje";

function takeField(boxes: OcrBox[], kind: FieldKind, claimed: Set<OcrBox>) {
  const labels = boxes.filter((box) => !claimed.has(box) && kindOf(box.text) === kind);
  const label =
    labels.find((box) => ownsValue(box.text, kind) || partner(box, boxes, kind, claimed)) ??
    labels[0];
  if (!label) return null;
  claimed.add(label);
  if (ownsValue(label.text, kind)) return label.text;
  const beside = rowPartners(label, boxes, kind, claimed);
  if (beside.length) {
    beside.forEach((box) => claimed.add(box));
    return [label.text, ...beside.map((box) => box.text)].join(" ");
  }
  const below = belowPartner(label, boxes, kind, claimed);
  if (below) {
    claimed.add(below);
    return `${label.text} ${below.text}`;
  }
  return label.text;
}

function partner(label: OcrBox, boxes: OcrBox[], kind: FieldKind, claimed: Set<OcrBox>) {
  return (
    rowPartners(label, boxes, kind, claimed).length > 0 ||
    belowPartner(label, boxes, kind, claimed) !== null
  );
}

function rowPartners(label: OcrBox, boxes: OcrBox[], kind: FieldKind, claimed: Set<OcrBox>) {
  return boxes
    .filter(
      (box) =>
        box !== label &&
        !claimed.has(box) &&
        kindOf(box.text) === null &&
        overlap(label, box) >= 0.45 &&
        box.left + 8 >= label.left &&
        valueLike(box.text, kind),
    )
    .sort((a, b) => a.left - b.left);
}

function belowPartner(label: OcrBox, boxes: OcrBox[], kind: FieldKind, claimed: Set<OcrBox>) {
  const height = Math.max(1, label.bottom - label.top);
  const limit = Math.max(80, height * 2.5);
  return (
    boxes
      .filter(
        (box) =>
          box !== label &&
          !claimed.has(box) &&
          kindOf(box.text) === null &&
          box.top >= label.bottom - 4 &&
          box.top - label.bottom <= limit &&
          valueLike(box.text, kind),
      )
      .sort((a, b) => a.top - b.top || a.left - b.left)[0] ?? null
  );
}

function kindOf(text: string): FieldKind | null {
  if (/\btarifa\b/i.test(text)) return "tarifa";
  if (/\brecogida\b/i.test(text)) return "recogida";
  if (/\bviaje\b/i.test(text) && !/prueba/i.test(text)) return "viaje";
  return null;
}

function ownsValue(text: string, kind: FieldKind) {
  return kind === "tarifa" ? moneyCents(text) !== null : spanLike(text);
}

function valueLike(text: string, kind: FieldKind) {
  if (kind === "tarifa") return /\$\s*\d/.test(text) || /\d{1,3}(?:\.\d{3})+/.test(text);
  return spanLike(text);
}

function spanLike(text: string) {
  return (
    /\d+(?:[.,]\d+)?\s*min\b/i.test(text) ||
    /[—–−-]\s*min\b/i.test(text) ||
    /\d+(?:[.,]\d+)?\s*km\b/i.test(text) ||
    /[—–−-]\s*km\b/i.test(text)
  );
}

function overlap(label: OcrBox, box: OcrBox) {
  const top = Math.max(label.top, box.top);
  const bottom = Math.min(label.bottom, box.bottom);
  const height = Math.min(label.bottom - label.top, box.bottom - box.top);
  if (height <= 0) return 0;
  return (bottom - top) / height;
}

function moneyCents(line: string) {
  const matches = [...line.matchAll(/\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/g)];
  if (matches.length > 1) return null;
  const chosen = matches.length === 1 ? matches[0] : looseMoney(line);
  if (!chosen) return null;
  const whole = chosen[1].replace(/\./g, "");
  const fraction = (chosen[2] ?? "00").padEnd(2, "0");
  return Number(whole) * 100 + Number(fraction);
}

function looseMoney(line: string) {
  if (!/\btarifa\b/i.test(line)) return null;
  const matches = [...line.matchAll(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/g)];
  return matches.length === 1 ? matches[0] : null;
}

function durationAndDistance(line: string) {
  return { seconds: durationSeconds(line), meters: distanceMeters(line) };
}

function durationSeconds(line: string) {
  if (/[—–−-]\s*min\b/i.test(line) && !/\d+(?:[.,]\d+)?\s*min\b/i.test(line)) return null;
  const match = line.match(/(\d+(?:[.,]\d+)?)\s*min\b/i);
  if (!match) return null;
  const minutes = Number(match[1].replace(",", "."));
  if (!Number.isFinite(minutes)) return null;
  return Math.round(minutes * 60);
}

function distanceMeters(line: string) {
  if (/[—–−-]\s*km\b/i.test(line)) return null;
  const match = line.match(/(\d+(?:[.,]\d+)?)\s*km\b/i);
  if (!match) return null;
  const kilometers = Number(match[1].replace(",", "."));
  if (!Number.isFinite(kilometers)) return null;
  return Math.round(kilometers * 1000);
}

function sumParts(first: number | null, second: number | null, includeFirst: boolean) {
  if (second === null) return null;
  if (!includeFirst) return second;
  if (first === null) return null;
  return first + second;
}
