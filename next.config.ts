import type { NextConfig } from "next";

const config: NextConfig = {
  // gRPC and PGlite load native/wasm assets at runtime; keep them out of the server bundle.
  serverExternalPackages: ["@grpc/grpc-js", "@grpc/proto-loader", "@electric-sql/pglite", "pg"],
};

export default config;
