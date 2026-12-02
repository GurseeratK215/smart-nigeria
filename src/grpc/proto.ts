import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";
import path from "node:path";

export const PROTO_PATH = path.join(process.cwd(), "proto", "recommendation.proto");

export interface GetRecommendationsRequest {
  studentId: string;
  grade: number;
  completedCourses: string[];
  interest: string;
  limit: number;
}

export interface GetRecommendationsResponse {
  recommendations: { courseId: string; title: string; level: string; reason: string; score: number }[];
  inferredInterests: string[];
}

export function loadService() {
  const def = protoLoader.loadSync(PROTO_PATH, { keepCase: false, longs: Number, defaults: true, arrays: true });
  const pkg = grpc.loadPackageDefinition(def) as unknown as {
    smartnigeria: { v1: { RecommendationService: grpc.ServiceClientConstructor } };
  };
  return pkg.smartnigeria.v1.RecommendationService;
}
