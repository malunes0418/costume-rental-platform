import { describe, expect, it } from "vitest";

import { settlePayMongoReturn } from "./paymongoReturnView";

describe("settlePayMongoReturn", () => {
  it("keeps a cancelled checkout cancelled while PayMongo still shows it unpaid", () => {
    expect(settlePayMongoReturn({ result: "cancel", status: "PENDING", canRetry: false })).toEqual({
      view: "cancelled",
      retry: false
    });
    expect(settlePayMongoReturn({ result: "cancel", status: "PENDING", canRetry: true })).toEqual({
      view: "cancelled",
      retry: false
    });
  });

  it("shows paid when PayMongo collected the money after a cancel redirect", () => {
    expect(settlePayMongoReturn({ result: "cancel", status: "PAID", canRetry: true })).toEqual({
      view: "paid",
      retry: false
    });
  });

  it("shows cancelled when PayMongo reports the checkout failed after the buyer left", () => {
    expect(settlePayMongoReturn({ result: "cancel", status: "FAILED", canRetry: false })).toEqual({
      view: "cancelled",
      retry: false
    });
  });

  it("waits, then says not confirmed, when the buyer did not cancel", () => {
    expect(settlePayMongoReturn({ result: "success", status: "PENDING", canRetry: true })).toEqual({
      view: "confirming",
      retry: true
    });
    expect(settlePayMongoReturn({ result: "success", status: "PENDING", canRetry: false })).toEqual({
      view: "pending",
      retry: false
    });
  });

  it("shows a failed payment when the buyer did not cancel", () => {
    expect(settlePayMongoReturn({ result: "failure", status: "FAILED", canRetry: true })).toEqual({
      view: "failed",
      retry: false
    });
    expect(settlePayMongoReturn({ result: null, status: "error", canRetry: false })).toEqual({
      view: "pending",
      retry: false
    });
    expect(settlePayMongoReturn({ result: "failure", status: "error", canRetry: false })).toEqual({
      view: "failed",
      retry: false
    });
  });
});
