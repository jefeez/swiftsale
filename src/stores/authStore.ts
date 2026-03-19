import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { StaffMember } from '@/types/staff';
import { storage } from '@/services/storage';
import { verifyPassword } from '@/lib/authPassword';
import { findStaffByLoginId, staffMemberCanLogin } from '@/lib/staffCredentials';

/** Dados do usuário na sessão (sem hash de senha). */
export type SessionUser = Pick<StaffMember, 'id' | 'name' | 'role' | 'loginId'>;

type LoginResult = 'ok' | 'invalid' | 'inactive' | 'not_found';

interface AuthState {
  user: SessionUser | null;
  login: (loginId: string, password: string) => Promise<LoginResult>;
  logout: () => void;
  /** Remove sessão se o cadastro sumiu, foi desativado ou perdeu credenciais. */
  validateSessionAgainstStaff: (staff: StaffMember[]) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,

      login: async (loginId, password) => {
        const staff = storage.getStaff();
        const member = findStaffByLoginId(staff, loginId);
        if (!member) return 'not_found';
        if (!member.active) return 'inactive';
        if (!staffMemberCanLogin(member)) return 'not_found';
        const ok = await verifyPassword(password, member.passwordHash!);
        if (!ok) return 'invalid';
        set({
          user: {
            id: member.id,
            name: member.name,
            role: member.role,
            loginId: member.loginId,
          },
        });
        return 'ok';
      },

      logout: () => set({ user: null }),

      validateSessionAgainstStaff: (staff) => {
        const u = get().user;
        if (!u) return;
        const m = staff.find((s) => s.id === u.id);
        if (!m || !staffMemberCanLogin(m)) {
          set({ user: null });
        }
      },
    }),
    {
      name: 'pos-auth-session',
      partialize: (s) => ({ user: s.user }),
    },
  ),
);
