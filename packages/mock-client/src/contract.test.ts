import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createStore } from "./index";

const spec = ["drive.yaml", "smart.yaml", "go.yaml"]
  .map((name) => readFileSync(join(process.cwd(), "contracts", name), "utf8"))
  .join("\n");

const paths: Record<string, string> = {
  signIn: "/v1/drive/session",
  startPayment: "/v1/drive/payments",
  completePayment: "/v1/drive/payments/{id}/complete",
  listLedger: "/v1/drive/me/ledger",
  getVehicle: "/v1/drive/me/vehicle",
  listDocuments: "/v1/drive/me/documents",
  search: "/v1/go/search",
  issueQuote: "/v1/go/quotes",
  createReservation: "/v1/go/reservations",
  cancelReservation: "/v1/go/reservations/{id}/cancel",
  smartSignUp: "/v1/smart/sign-up",
  smartVerify: "/v1/smart/verify",
  smartSignIn: "/v1/smart/session",
  smartSetTarget: "/v1/smart/me/target",
  smartQuote: "/v1/smart/quotes",
  smartList: "/v1/smart/decisions",
  smartClose: "/v1/smart/decisions/{id}/close",
};

test("cada operación del mock tiene un path en el OpenAPI", () => {
  const store = createStore();
  const operations = Object.entries(store)
    .filter((entry) => typeof entry[1] === "function")
    .map(([name]) => name);
  assert.deepEqual(operations.sort(), Object.keys(paths).sort());
  for (const name of operations) {
    assert.equal(spec.includes(paths[name]), true, name);
    assert.equal(spec.includes(`operationId: ${name}`), true, name);
  }
  for (const error of [
    "credencial",
    "bloqueada",
    "sin-saldo",
    "monto",
    "divisor",
    "stock",
    "cotizacion",
  ]) {
    assert.equal(spec.includes(error), true, error);
  }
});
