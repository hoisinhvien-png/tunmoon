/** Hình minh họa trong public/hinh.svg; từ chưa có hình thì dùng emoji. */
export function Pic({ src, emoji, className = "h-16 w-16", label }: { src: string | null; emoji?: string | null; className?: string; label?: string }) {
  if (!src) return <span className={`inline-flex items-center justify-center text-5xl ${className}`} aria-hidden>{emoji ?? "🖼️"}</span>;
  return (
    <svg className={className} viewBox="0 0 32 32" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <use href={src} />
    </svg>
  );
}
export const Icon = ({ name, className = "h-8 w-8" }: { name: string; className?: string }) => <Pic src={`/hinh.svg#${name}`} className={className} />;
