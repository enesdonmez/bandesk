import { cn } from "@/lib/cn";

/**
 * Template'lerdeki logos marquee: yatay, sonsuz döngüde kayan şerit.
 * İçerik iki kez çizilip translateX(-50%) ile döngüye girer.
 */
export function Marquee({
  items,
  className,
}: {
  items: string[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group relative flex overflow-hidden border-y border-line-soft bg-surface/60 py-4",
        className,
      )}
      aria-hidden
    >
      <div className="animate-[marquee-x_36s_linear_infinite] group-hover:[animation-play-state:paused] flex min-w-full shrink-0 items-center justify-around gap-12 pr-12">
        {items.map((item) => (
          <span
            key={item}
            className="text-dim/80 text-sm font-medium tracking-wide whitespace-nowrap"
          >
            {item}
          </span>
        ))}
      </div>
      <div className="animate-[marquee-x_36s_linear_infinite] group-hover:[animation-play-state:paused] flex min-w-full shrink-0 items-center justify-around gap-12 pr-12">
        {items.map((item) => (
          <span
            key={item}
            className="text-dim/80 text-sm font-medium tracking-wide whitespace-nowrap"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
