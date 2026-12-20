import { Button } from '@eds/ui';
import { signOutAction } from '@/lib/auth-actions';

export function SignOutButton({ tone = 'secondary' }: { tone?: 'secondary' | 'ghost' }) {
  return (
    <form action={signOutAction}>
      <Button type="submit" variant={tone} size="sm">
        Sign out
      </Button>
    </form>
  );
}
