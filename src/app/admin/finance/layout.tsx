import { requireAdminSession } from '@/lib/admin-session';
import { AdminNav } from '@/components/admin/AdminNav';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminSidebarBrand } from '@/components/admin/AdminSidebarBrand';
import { AdminSidebarFooter } from '@/components/admin/AdminSidebarFooter';
import { FinanceMobileTabs } from '@/components/admin/finance/FinanceMobileTabs';

// Its own top-level shell (a sibling of (dashboard)) so Finance gets its
// phone/tablet tab strip under the top bar and no article-count header.
export default async function FinanceLayout({ children }: { children: React.ReactNode }) {
  const { adminName, adminEmail, isAdmin, articleCount } = await requireAdminSession();

  return (
    <AdminShell
      sidebar={
        <>
          <AdminSidebarBrand />
          <AdminNav isAdmin={isAdmin} articleCount={articleCount} />
          <AdminSidebarFooter adminName={adminName} adminEmail={adminEmail} />
        </>
      }
      belowHeader={<FinanceMobileTabs />}
    >
      {children}
    </AdminShell>
  );
}
