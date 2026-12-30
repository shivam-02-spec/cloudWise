import { describe, expect, it } from "vitest";
import {
  isValidObjectIdFormat,
  validateWorkloadInput,
} from "@/validators/workloadValidator";

const validCurve: number[] = Array.from({ length: 24 }, (_, i) => (i % 2 === 0 ? 40 : 80));

const validPayload = {
  applicationName: "Campus Quiz App",
  users: 250,
  storageGb: 100,
  transferOutGb: 200,
  osControlRequired: false,
  dataOnCampus: false,
  applicationType: "deploy" as const,
  trafficCurve: validCurve,
};

describe("validateWorkloadInput", () => {
  it("accepts a valid workload payload", () => {
    const res = validateWorkloadInput(validPayload);
    expect(res.valid).toBe(true);
    expect(res.data?.applicationName).toBe("Campus Quiz App");
    expect(res.data?.sharedConsortium).toBe(false);
  });

  it("rejects missing required fields", () => {
    const res = validateWorkloadInput({});
    expect(res.valid).toBe(false);
    expect(res.errors.applicationName).toBeDefined();
    expect(res.errors.users).toBeDefined();
    expect(res.errors.storageGb).toBeDefined();
    expect(res.errors.transferOutGb).toBeDefined();
    expect(res.errors.osControlRequired).toBeDefined();
    expect(res.errors.dataOnCampus).toBeDefined();
    expect(res.errors.trafficCurve).toBeDefined();
  });

  it("rejects negative traffic values", () => {
    const curve = [...validCurve];
    curve[5] = -10;
    const res = validateWorkloadInput({ ...validPayload, trafficCurve: curve });
    expect(res.valid).toBe(false);
    expect(res.errors.trafficCurve).toContain("05:00");
  });

  it("rejects traffic curve with length other than 24", () => {
    const res = validateWorkloadInput({ ...validPayload, trafficCurve: [10, 20, 30] });
    expect(res.valid).toBe(false);
    expect(res.errors.trafficCurve).toContain("24");
  });

  it("rejects NaN / non-numeric traffic values", () => {
    const curve: unknown[] = [...validCurve];
    curve[12] = "abc";
    const res = validateWorkloadInput({ ...validPayload, trafficCurve: curve });
    expect(res.valid).toBe(false);
    expect(res.errors.trafficCurve).toBeDefined();
  });

  it("rejects invalid user counts (zero, negative, decimal)", () => {
    expect(validateWorkloadInput({ ...validPayload, users: 0 }).valid).toBe(false);
    expect(validateWorkloadInput({ ...validPayload, users: -5 }).valid).toBe(false);
    expect(validateWorkloadInput({ ...validPayload, users: 12.5 }).valid).toBe(false);
  });

  it("rejects negative storage and data transfer", () => {
    const res = validateWorkloadInput({
      ...validPayload,
      storageGb: -1,
      transferOutGb: -20,
    });
    expect(res.valid).toBe(false);
    expect(res.errors.storageGb).toBeDefined();
    expect(res.errors.transferOutGb).toBeDefined();
  });

  it("validates MongoDB ObjectId hex format", () => {
    expect(isValidObjectIdFormat("507f1f77bcf86cd799439011")).toBe(true);
    expect(isValidObjectIdFormat("not-an-id")).toBe(false);
    expect(isValidObjectIdFormat("12345")).toBe(false);
  });
});
