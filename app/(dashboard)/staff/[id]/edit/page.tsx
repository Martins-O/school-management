'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';

export default function EditStaffRedirect() {
  const router = useRouter();
  const params = useParams();

  useEffect(() => {
    router.replace(`/staff/${params.id}`);
  }, [router, params.id]);

  return null;
}
