import { getBillView, isId } from "@/lib/server/bills";
import { fail, ok, readJson } from "@/lib/server/http";
import type { BillView } from "@/lib/types";

// "Your tabs": fetch several bills at once by id. Returns the same public view as GET /api/bills/[id];
// the ids themselves are the access key, so this reveals nothing extra. Missing ids are omitted.
export async function POST(req: Request) {
  const body = await readJson(req);
  const ids = Array.isArray(body?.ids) ? [...new Set((body.ids as unknown[]).filter(isId))].slice(0, 50) : null;
  if (!ids) return fail(400, "bad request");
  const views = await Promise.all(ids.map((id) => getBillView(id)));
  return ok<{ bills: BillView[] }>({ bills: views.filter((v): v is BillView => v !== null) });
}
