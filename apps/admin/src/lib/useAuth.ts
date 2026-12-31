'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApolloClient, useMutation, useQuery } from '@apollo/client/react';
import { LogoutDocument, MeDocument } from '@/src/gql/graphql';

export function useRequireAuth() {
  const router = useRouter();
  const { data, loading, error } = useQuery(MeDocument, { fetchPolicy: 'network-only' });

  useEffect(() => {
    if (!loading && (error || !data?.me)) {
      router.replace('/login');
    }
  }, [loading, error, data, router]);

  return { me: data?.me, loading };
}

export function useLogout() {
  const router = useRouter();
  const client = useApolloClient();
  const [logout] = useMutation(LogoutDocument);

  return async () => {
    await logout().catch(() => undefined);
    await client.clearStore();
    router.replace('/login');
  };
}
