import type { Metadata } from 'next';
import { SiteLayout } from '@/components/site-layout';
import { FileText } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'The terms and conditions for using SwiftTrack Express services.',
};

export default function TermsPage() {
  return (
    <SiteLayout>
      <div className="container mx-auto max-w-3xl px-4 py-16 lg:py-24">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <FileText className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Terms of Service
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Last updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>

        <div className="prose prose-sm max-w-none space-y-6 text-muted-foreground">
          <section>
            <h2 className="text-xl font-semibold text-foreground">1. Acceptance of Terms</h2>
            <p className="mt-2">
              By accessing SwiftTrack Express services, you agree to be bound by these
              terms. If you do not agree, please discontinue use of our services.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-foreground">2. Shipping Services</h2>
            <p className="mt-2">
              We strive to deliver all shipments within estimated timeframes. However,
              delays caused by customs, weather, or other factors beyond our control
              may occur. We are not liable for such delays.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-foreground">3. Prohibited Items</h2>
            <p className="mt-2">
              You agree not to ship illegal, hazardous, or prohibited items. A full
              list of prohibited items is available upon request.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-foreground">4. Liability</h2>
            <p className="mt-2">
              Our liability is limited to the declared value of the shipment or the
              insurance coverage purchased, whichever is lower.
            </p>
          </section>
          <section>
            <h2 className="text-xl font-semibold text-foreground">5. Contact</h2>
            <p className="mt-2">
              For questions about these terms, contact us at swiift.expresss@gmail.com.
            </p>
          </section>
        </div>
      </div>
    </SiteLayout>
  );
}
