/** Fine dust, from `specks`. In this lesson it's always money that went to fees. */
export const Specks = ({ paths }: { paths: string[] }) => paths.map((d, size) => (
  <path key={size} d={d} fill="none" strokeLinecap="round" className="stroke-fg" strokeWidth={[1, 1.4, 2][size]} strokeOpacity={[0.4, 0.6, 0.85][size]} />
));
