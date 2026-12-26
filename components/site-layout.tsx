import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';

// Shared site layout with navbar and footer for public pages
export function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 overflow-x-clip">{children}</main>
      <Footer />
    </div>
  );
}
