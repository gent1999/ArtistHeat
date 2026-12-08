import { requireAdminSession } from '@/lib/admin-session';
import { AdminNav } from '@/components/admin/AdminNav';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminSidebarBrand } from '@/components/admin/AdminSidebarBrand';
import { AdminSidebarFooter } from '@/components/admin/AdminSidebarFooter';

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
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
      header={
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 bg-red-600" />
          {articleCount} articles
        </span>
      }
    >
      {children}
    </AdminShell>
  );
}
