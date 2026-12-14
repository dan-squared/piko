import { getSessionUser } from '@/lib/auth';
import { getDashboardPayload } from '@/lib/dashboard-data';
import { OwnerPortalClient } from '@/components/dashboard/OwnerPortalClient';
import { AuthForm } from '@/components/dashboard/AuthForm';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) {
    return <AuthForm mode="login" />;
  }
  const initialData = await getDashboardPayload(user, '14d');
  return <OwnerPortalClient initialData={initialData} />;
}
