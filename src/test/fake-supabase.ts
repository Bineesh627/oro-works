export type Call = {
  table: string;
  op: "select" | "insert" | "update" | "delete" | "rpc";
  filters: Record<string, unknown>;
  payload?: unknown;
};
export type Reply = {
  data?: unknown;
  error?: { message: string; code?: string } | null;
  count?: number;
};

// Minimal stand-in for the Supabase query builder: records each call and
// answers from a handler, so tests can script database behaviour.
export function fakeSupabase(handler: (call: Call) => Reply) {
  const calls: Call[] = [];
  const respond = (call: Call) => {
    calls.push(call);
    const r = handler(call);
    return {
      data: r.data ?? null,
      error: r.error ?? null,
      count: r.count ?? null,
    };
  };
  const client = {
    calls,
    from(table: string) {
      const call: Call = { table, op: "select", filters: {} };
      const b: Record<string, unknown> = {
        select: () => b,
        insert: (p: unknown) => ((call.op = "insert"), (call.payload = p), b),
        update: (p: unknown) => ((call.op = "update"), (call.payload = p), b),
        delete: () => ((call.op = "delete"), b),
        eq: (k: string, v: unknown) => ((call.filters[k] = v), b),
        not: () => b,
        order: () => b,
        limit: () => b,
        single: () => Promise.resolve(respond(call)),
        maybeSingle: () => Promise.resolve(respond(call)),
        then: (res: (v: unknown) => unknown, rej: (e: unknown) => unknown) =>
          Promise.resolve(respond(call)).then(res, rej),
      };
      return b;
    },
    rpc: (name: string, args: unknown) =>
      Promise.resolve(
        respond({
          table: `rpc:${name}`,
          op: "rpc",
          filters: {},
          payload: args,
        }),
      ),
  };
  return client;
}
