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
  /**
   * Identificador único para login (e-mail ou nome de usuário, sem espaços).
   * Opcional: sem `loginId` + `passwordHash` o membro não acessa o sistema.
   */
  loginId?: string;
  /** SHA-256 (hex) da senha com salt interno — nunca armazenar senha em texto puro. */
  passwordHash?: string;
}
