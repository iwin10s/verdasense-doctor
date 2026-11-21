/** Session actions for the auth pages (architecture §2.3: data only in data/). */
import { repositories } from '@/data/source';

export async function signIn(email: string, password: string) {
  const repos = await repositories();
  await repos.session.signIn(email.trim(), password);
}

export async function requestPasswordReset(email: string) {
  const repos = await repositories();
  await repos.session.requestPasswordReset(email.trim());
}
