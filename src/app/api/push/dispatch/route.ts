import { getStaffRole } from "@/lib/data/staff";
import { dispatchPending } from "@/lib/push/dispatch";

export async function POST() {
  const role = await getStaffRole();
  if (role !== "admin" && role !== "mesario" && role !== "redator") return Response.json({ error: "Sem permissão" }, { status: 403 });
  return dispatchPending();
}
