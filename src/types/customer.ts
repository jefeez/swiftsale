export interface Customer {
  id: string;
  name: string;
  /** Apelido ou nome fantasia (opcional). */
  nickname?: string;
  email?: string;
  phone?: string;
  document?: string;
  notes?: string;
  createdAt: string;
}
