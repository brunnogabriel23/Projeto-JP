import { redirect } from "next/navigation";
import { getStaffRole } from "@/lib/data/staff";

export default async function AdminHome() {
  const role = await getStaffRole();
  redirect(role === "redator" ? "/admin/redacao" : role ? "/admin/mesa" : "/admin/login");
}
