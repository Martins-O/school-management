'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function CreateStudentRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/students/new');
  }, [router]);

  return null;
}
