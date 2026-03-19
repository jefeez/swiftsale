import type { StaffMember } from '@/types/staff';

export function staffMemberCanLogin(s: StaffMember): boolean {
  return Boolean(s.active && s.loginId?.trim() && s.passwordHash);
}

/** Há pelo menos um usuário que pode fazer login? Se não, o PDV entra em modo configuração (sem bloqueio). */
export function anyStaffHasLoginCredentials(staff: StaffMember[]): boolean {
  return staff.some(staffMemberCanLogin);
}

export function findStaffByLoginId(staff: StaffMember[], loginId: string): StaffMember | undefined {
  const q = loginId.trim().toLowerCase();
  if (!q) return undefined;
  return staff.find((s) => s.loginId && s.loginId.trim().toLowerCase() === q);
}
