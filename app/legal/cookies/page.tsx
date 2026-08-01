import type { Metadata } from 'next';
import { SiteLayout } from '@/components/site-layout';
import { Cookie } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'How SwiftTrack Express uses cookies and similar technologies.',
};

export default function CookiesPage() {
  return (
    <SiteLayout>
      <div className="container mx-auto max-w-3xl px-4 py-16 lg:py-24">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Cookie className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Cookie Policy
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>

        <div className="prose prose-sm max-w-none space-y-6 text-muted-foreground">
          <section>
            <h2 className="text-xl font-semibold text-foreground">1. What Are Cookies</h2>
            <p className="mt-2">
              Cookies are small text files stored on your device when you visit our
              website. They help us provide a better user experience.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-foreground">2. How We Use Cookies</h2>
            <p className="mt-2">
              We use essential cookies for authentication and session management,
              analytics cookies to understand usage patterns, and preference cookies
              to remember your settings.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-foreground">3. Managing Cookies</h2>
            <p className="mt-2">
              You can control and delete cookies through your browser settings.
              Disabling cookies may affect some features of our website.
            </p>
          </section>
        </div>
      </div>
    </SiteLayout>
  );
}
