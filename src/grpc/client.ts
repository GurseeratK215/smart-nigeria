import * as grpc from "@grpc/grpc-js";
import { loadService, type GetRecommendationsRequest, type GetRecommendationsResponse } from "./proto";

type Client = grpc.Client & {
  getRecommendations(
    req: Partial<GetRecommendationsRequest>,
    opts: grpc.CallOptions,
    cb: (err: grpc.ServiceError | null, res: GetRecommendationsResponse) => void,
  ): void;
};

const clients = new Map<string, Client>();

function clientFor(addr: string): Client {
  let c = clients.get(addr);
  if (!c) {
    const Service = loadService();
    c = new Service(addr, grpc.credentials.createInsecure()) as unknown as Client;
    clients.set(addr, c);
  }
  return c;
}

export function getRecommendations(
  req: Partial<GetRecommendationsRequest>,
  opts: { addr?: string; timeoutMs?: number } = {},
): Promise<GetRecommendationsResponse> {
  const addr = opts.addr ?? process.env.RECOMMENDER_ADDR ?? "127.0.0.1:50051";
  const deadline = new Date(Date.now() + (opts.timeoutMs ?? 2000));
  return new Promise((resolve, reject) => {
    clientFor(addr).getRecommendations(req, { deadline }, (err, res) => (err ? reject(err) : resolve(res)));
  });
}

export function closeClients() {
  for (const c of clients.values()) c.close();
  clients.clear();
}
