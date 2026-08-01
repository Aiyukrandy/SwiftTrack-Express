import type { Metadata } from 'next';
import { SiteLayout } from '@/components/site-layout';
import { Shield } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How SwiftTrack Express collects, uses, and protects your personal data.',
};

export default function PrivacyPage() {
  return (
    <SiteLayout>
      <div className="container mx-auto max-w-3xl px-4 py-16 lg:py-24">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Shield className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Privacy Policy
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>

        <div className="prose prose-sm max-w-none space-y-6 text-muted-foreground">
          <section>
            <h2 className="text-xl font-semibold text-foreground">1. Introduction</h2>
            <p className="mt-2">
              SwiftTrack Express (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;) is committed to protecting
              your privacy. This policy explains how we collect, use, and safeguard your
              personal information when you use our shipping and tracking services.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-foreground">2. Information We Collect</h2>
            <p className="mt-2">
              We collect information you provide directly, including name, email, phone
              number, shipping addresses, and payment details. We also automatically
              collect usage data such as IP addresses and browser information.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-foreground">3. How We Use Your Data</h2>
            <p className="mt-2">
              Your information is used to process shipments, provide tracking services,
              communicate updates, improve our services, and comply with legal
              obligations.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-foreground">4. Data Security</h2>
            <p className="mt-2">
              We employ industry-standard encryption and security measures to protect
              your data. Access is restricted to authorized personnel only.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-foreground">5. Your Rights</h2>
            <p className="mt-2">
              You have the right to access, correct, or delete your personal data.
              Contact us at swiift.expresss@gmail.com to exercise these rights.
            </p>
          </section>
        </div>
      </div>
    </SiteLayout>
  );
}
