import { notFound } from 'next/navigation';

// Tenant website rendering arrives with the theme engine (Phase 3). Until then
// every tenant host answers 404 rather than serving placeholder content.

export default function TenantSite() {
  notFound();
}
