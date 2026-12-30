'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { ApiError, errorMessage } from '@/lib/api';
import { BROKER_LABEL, isBroker, startBrokerConnect } from '@/lib/brokers';
import type { Account } from '@/types/api';

const SETTINGS = '/settings#brokers-h';

/**
 * Signs in to an account's broker again. A broker with its own login page opens
 * it with the keys already saved here. One connected with a pasted token needs a
 * new token, which Settings asks for.
 */
export function Reconnect({ account }: { account: Account }) {
  const toast = useToast();
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const { broker, sync } = account;
  if (!broker || !sync) return null;
  const label = `Reconnect ${BROKER_LABEL[broker]}`;
  if (!isBroker(broker)) return <ButtonLink href={SETTINGS} variant="secondary">{label}</ButtonLink>;

  const start = async () => {
    setStarting(true);
    try {
      await startBrokerConnect(broker, { connection_id: sync.connection_id });
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: 'error' });
      if (err instanceof ApiError && err.status === 404) router.push(SETTINGS); // the saved keys are gone
    } finally {
      setStarting(false);
    }
  };
  return <Button variant="secondary" loading={starting} onClick={() => void start()}>{label}</Button>;
}
