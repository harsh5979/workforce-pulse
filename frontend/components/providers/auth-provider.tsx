'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useSession } from '@/hooks/use-session';
import { expireSession, listenForChanges } from '@/lib/session';
import { Button } from '@/components/ui/button';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const protectedPage = usePathname().startsWith('/dashboard');
  const { data, dataUpdatedAt, isError, refetch } = useSession(protectedPage);

  const [warning, setWarning] = useState(false);


  useEffect(() => {
    if (!protectedPage) return;
    function restore(event: PageTransitionEvent) {
      if (event.persisted) location.reload();
    }
    window.addEventListener('pageshow', restore);
    const stop = listenForChanges();
    return () => {
      stop();
      window.removeEventListener('pageshow', restore);
    };
  }, [protectedPage]);

  useEffect(() => {
    if (!protectedPage || !data) return;
    const remaining = Date.parse(data.expiresAt) - data.serverTime - (Date.now() - dataUpdatedAt);
    if (!Number.isFinite(remaining)) return;
    const warn = setTimeout(() => setWarning(true), Math.max(0, remaining - 300000));
    const end = setTimeout(expireSession, Math.max(0, remaining));
    return () => { clearTimeout(warn); clearTimeout(end); };
  }, [protectedPage, data, dataUpdatedAt]);

  if (!protectedPage) return children;
  if (!data && isError) return <main role="alert" className="p-6">
    Couldn’t verify your session. <Button onClick={() => refetch()}>Try again</Button>
  </main>;
  if (!data) return <div role="status" className="animate-pulse bg-muted p-6">Checking session…</div>;
  return <>
    {warning && <p role="alert" className="fixed top-2 inset-x-2 z-50 mx-auto w-fit bg-primary text-primary-foreground p-3">
      Your session ends in under five minutes. Save your work.
    </p>}
    <AccountGate identity={JSON.stringify(data.user)}>{children}</AccountGate>
  </>;
}

function AccountGate({ identity, children }: { identity: string; children: React.ReactNode }) {
  const [initial] = useState(identity);
  useEffect(() => {
    if (initial !== identity) location.reload();
  }, [initial, identity]);
  return initial === identity ? children : null;
}
