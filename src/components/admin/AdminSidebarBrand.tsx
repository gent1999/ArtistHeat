import Link from 'next/link';

export function AdminSidebarBrand() {
  return (
    <Link href="/admin" className="flex shrink-0 items-center gap-2 border-b border-neutral-200 px-4 py-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="ArtistHeat" className="h-8 w-auto" />
      <span className="text-[10px] font-bold tracking-widest text-neutral-400 uppercase">Command Center</span>
    </Link>
  );
}
