export type SectorCount = { id: number; name: string; count: number | null };

/** Devuelve null si falta algún tipo: un gráfico parcial alteraría las proporciones. */
export function sectorDistribution(groups: SectorCount[]) {
  if (groups.some(({ count }) => count === null)) return null;
  const total = groups.reduce((sum, { count }) => sum + count!, 0);
  let counted = 0;
  return {
    total,
    items: groups.map((group) => {
      const start = total ? counted / total * 100 : 0;
      counted += group.count!;
      return { ...group, count: group.count!, percent: total ? Math.round(group.count! / total * 100) : 0, start, end: total ? counted / total * 100 : 0 };
    }),
  };
}
