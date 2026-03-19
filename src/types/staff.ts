/** Usuário / funcionário da equipe do PDV (cadastro local). */
export interface StaffMember {
  id: string;
  name: string;
  role?: string;
  email?: string;
  phone?: string;
  /** Se false, aparece como inativo na lista (não remove o registro). */
  active: boolean;
  notes?: string;
  createdAt: string;
}
