const PAGE_SIZE = 1000;

/**
 * Reads every row of a query, one page at a time.
 * The query must have a stable, unique ordering.
 */
export async function fetchAll<T>(
  query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const out: T[] = [];

  while (true) {
    const { data, error } = await query(out.length, out.length + PAGE_SIZE - 1);
    if (error) throw error;
    if (!data || data.length === 0) return out;
    out.push(...data);
  }
}