import { auth } from "../firebase";

export interface Staff {
  uid: string;
  email: string;
  role: string;
  displayName: string;
}

// Peran dibaca dari custom claims pada token — tidak pernah dari input frontend.
export async function currentStaff(): Promise<Staff | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const token = await user.getIdTokenResult();
  const role = String(token.claims.role ?? "");
  const active = token.claims.active === true;
  if (!active || !role) return null;
  return { uid: user.uid, email: user.email ?? "", role, displayName: user.displayName ?? "" };
}

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super Admin",
  HEADMASTER: "Kepala Sekolah",
  COORDINATOR: "Koordinator",
  OFFICER: "Petugas",
  COUNSELOR: "Guru BK",
  AUDITOR: "Auditor",
};

export const CAN_CHANGE_STATUS = ["SUPER_ADMIN", "COORDINATOR", "OFFICER"];
export const CAN_SEND_MESSAGES = ["SUPER_ADMIN", "COORDINATOR", "OFFICER", "COUNSELOR"];
export const CAN_VIEW_PRIVATE = ["SUPER_ADMIN", "COORDINATOR", "COUNSELOR"];
export const CAN_ASSIGN = ["SUPER_ADMIN", "COORDINATOR"];
export const CAN_EXPORT_OPERATIONAL = ["SUPER_ADMIN", "COORDINATOR", "OFFICER"];
