// Posição de cada vaga no campo: [x%, y%], y=0 é o próprio gol. Vaga 1 = goleiro.
const line = (count: number, y: number): [number, number][] =>
  Array.from({ length: count }, (_, i) => [Math.round(((i + 1) / (count + 1)) * 100 + (i - (count - 1) / 2) * 4), y]);

const build = (...lines: [number, number][]): [number, number][] => [
  [50, 6],
  ...lines.flatMap(([count, y]) => line(count, y)),
];

export const formations: Record<string, [number, number][]> = {
  "4-3-3": build([4, 26], [3, 52], [3, 80]),
  "4-4-2": build([4, 26], [4, 54], [2, 82]),
  "4-2-3-1": build([4, 24], [2, 43], [3, 63], [1, 84]),
  "4-5-1": build([4, 26], [5, 54], [1, 82]),
  "3-5-2": build([3, 25], [5, 52], [2, 81]),
  "3-4-3": build([3, 25], [4, 52], [3, 81]),
};
