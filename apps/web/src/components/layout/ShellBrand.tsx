'use client';

import { FotolioLogo } from '@/components/FotolioLogo';
import { StudioLogo } from '@/components/StudioLogo';
import { useCustomerBranding } from '@/hooks/useBranding';
import { useAuthStore } from '@/store/authStore';

/**
 * The mark that heads the dashboard shell: the sidebar on desktop, the header
 * on narrow screens.
 *
 * <p>A photographer is in Fotolio and sees Fotolio's. A Customer is in their
 * studio's portal, so where the studio's plan puts its logo on Customer pages,
 * the studio's logo heads it instead. Until that answer arrives, and for every
 * studio without one, it stays Fotolio's — the shell looks as it always did.
 */
export function ShellBrand({ theme }: Readonly<{ theme: 'light' | 'dark' }>) {
  const isCustomer = useAuthStore((s) => s.user?.role?.toUpperCase() === 'CUSTOMER');
  const { data } = useCustomerBranding(isCustomer);
  const logoUrl = isCustomer ? data?.branding.logoUrl : null;

  if (logoUrl && data) {
    return <StudioLogo src={logoUrl} name={data.studioName} height={32} maxWidth={180} />;
  }
  return <FotolioLogo theme={theme} showText={true} />;
}
