'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { listHref } from '../lib/catalogo/list-query';

/** Los datos llegan del servidor; este control solo actualiza la URL y refresca tras una baja confirmada. */
export function useListNavigation(search: string) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setDraft] = useState(search);
  const [previousSearch, setPreviousSearch] = useState(search);
  const latest = useRef(search);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (search !== previousSearch) {
    setPreviousSearch(search);
    setDraft(search);
  }
  useEffect(() => { latest.current = search; }, [search]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  function setQuery(value: string) {
    latest.current = value;
    setDraft(value);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => router.replace(listHref(pathname, value, 1), { scroll: false }), 300);
  }

  function setPage(page: number) {
    if (timer.current) clearTimeout(timer.current);
    router.push(listHref(pathname, latest.current, page), { scroll: false });
  }

  return { query, setQuery, setPage, refetch: () => router.refresh() };
}
