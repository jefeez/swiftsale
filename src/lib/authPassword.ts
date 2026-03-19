/** Salt fixo da aplicação (não é segredo forte; dados ficam no navegador). */
const AUTH_SALT = 'swift-sale-pdv-auth-v1';

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function hashPassword(plain: string): Promise<string> {
  const data = new TextEncoder().encode(`${AUTH_SALT}|${plain}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return toHex(digest);
}

export async function verifyPassword(plain: string, storedHash: string): Promise<boolean> {
  if (!storedHash) return false;
  const h = await hashPassword(plain);
  return h === storedHash;
}
