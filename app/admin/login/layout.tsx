'use client';

import { Suspense } from 'react';
import { Spinner } from '@/components/ui/spinner';

function LoginFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner size="lg" />
    </div>
  );
}

export default function AdminLoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<LoginFallback />}>
      {children}
    </Suspense>
  );
}
