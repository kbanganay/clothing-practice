export default function Price({ current, original }: { current?: string; original?: string }) {
  return <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
    <span>{original && <span className="sr-only">Sale price </span>}{current}</span>
    {original && <del className="text-[0.75em] font-normal opacity-70"><span className="sr-only">Original price </span>{original}</del>}
  </span>
}
