import * as grpc from "@grpc/grpc-js";
import { recommend } from "../lib/recommend/engine";
import { loadService, type GetRecommendationsRequest, type GetRecommendationsResponse } from "./proto";

const getRecommendations: grpc.handleUnaryCall<GetRecommendationsRequest, GetRecommendationsResponse> = (call, callback) => {
  const req = call.request;
  if (!req.studentId) return callback({ code: grpc.status.INVALID_ARGUMENT, message: "student_id is required" });
  try {
    const { recommendations, interests } = recommend({
      grade: req.grade,
      completedCourses: req.completedCourses,
      interest: req.interest,
      limit: req.limit,
    });
    callback(null, { recommendations, inferredInterests: interests });
  } catch (e) {
    const code = e instanceof RangeError ? grpc.status.INVALID_ARGUMENT : grpc.status.INTERNAL;
    callback({ code, message: e instanceof Error ? e.message : "internal error" });
  }
};

/** Starts the service. Pass port 0 to bind a free port (used by tests). */
export function startServer(addr = "127.0.0.1:50051"): Promise<{ server: grpc.Server; port: number }> {
  const server = new grpc.Server();
  server.addService(loadService().service, { getRecommendations });
  return new Promise((resolve, reject) => {
    server.bindAsync(addr, grpc.ServerCredentials.createInsecure(), (err, port) => (err ? reject(err) : resolve({ server, port })));
  });
}

if (process.argv[1]?.endsWith("server.ts") || process.argv[1]?.endsWith("server.js")) {
  const addr = process.env.RECOMMENDER_ADDR || "127.0.0.1:50051";
  startServer(addr).then(({ port }) => {
    console.log(`RecommendationService listening on port ${port}`);
  });
}
