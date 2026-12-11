import { useState, useEffect, useCallback } from 'react';

type FetchFunction<T> = (query?: string, page?: number) => Promise<{
  data: T[],
  pagination: {
    last_page: number
  }
}>;

export function usePaginateFetch<T>(
  fetcher: FetchFunction<T>,
  initialQuery: string = '',
  initialPage: number = 1
) {
  const [data, setData] = useState<T[]>([]);
  const [query, setQuery] = useState(initialQuery);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const [revision, setRevision] = useState(0);

  const changeQuery = useCallback((value: string) => {
    setQuery(value);
    setPage(1);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetcher(query, page)
      .then(({ data, pagination }) => {
        if (!active) return;
        const lastPage = pagination?.last_page;
        if (!Array.isArray(data) || !Number.isInteger(lastPage) || lastPage < 1) {
          throw new Error('La respuesta del listado no tiene una paginación válida.');
        }
        setTotalPages(lastPage);
        if (page > lastPage) {
          setPage(lastPage);
        } else {
          setData(data);
        }
      })
      .catch(err => {
        if (active) setError(err);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [fetcher, query, page, revision]);

  return {
    data,
    page,
    totalPages,
    loading,
    error,
    query,
    setQuery: changeQuery,
    setPage,
    refetch: () => setRevision(value => value + 1),
  };
}

