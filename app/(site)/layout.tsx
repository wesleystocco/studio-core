import { SmoothScroll } from '@/components/motion';
import { Toaster } from '@/components/ui';
export const dynamic = 'force-dynamic';
export default function SiteLayout({ children }: { children: React.ReactNode }) { return <><SmoothScroll /><main className="min-h-svh">{children}</main><Toaster /></>; }
