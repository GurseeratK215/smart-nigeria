import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Server } from "@grpc/grpc-js";
import { startServer } from "@/grpc/server";
import { closeClients, getRecommendations } from "@/grpc/client";

let server: Server;
let addr: string;

beforeAll(async () => {
  const started = await startServer("127.0.0.1:0");
  server = started.server;
  addr = `127.0.0.1:${started.port}`;
});

afterAll(() => {
  closeClients();
  server.forceShutdown();
});

describe("RecommendationService over gRPC", () => {
  it("returns ranked recommendations and inferred interests", async () => {
    const res = await getRecommendations(
      { studentId: "s1", grade: 85, completedCourses: ["Introduction to Artificial Intelligence", "Data Science with Python"], limit: 2 },
      { addr },
    );
    expect(res.recommendations).toHaveLength(2);
    expect(res.inferredInterests).toContain("ai");
    expect(res.recommendations[0].reason.length).toBeGreaterThan(0);
  });

  it("maps validation errors to INVALID_ARGUMENT", async () => {
    await expect(getRecommendations({ studentId: "", grade: 50 }, { addr })).rejects.toMatchObject({ code: 3 });
    await expect(getRecommendations({ studentId: "s", grade: 200 }, { addr })).rejects.toMatchObject({ code: 3 });
  });
});
