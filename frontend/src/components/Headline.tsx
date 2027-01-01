import type { ReactNode, Ref } from 'react';

/** One sentence that says what the page is about, as on Home, on the same night. With a `ref` it can take the focus when it changes. */
export function Headline({ over, children, ref }: { over: ReactNode; children: ReactNode; ref?: Ref<HTMLHeadingElement> }) {
  return (
    <header className="flex flex-col gap-3">
      <div className="flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-fg-2">{over}</div>
      <h1 ref={ref} tabIndex={ref ? -1 : undefined}
          className="text-silver max-w-[46rem] text-[28px] font-normal leading-[34px] tracking-[-0.03em] outline-none md:text-[40px] md:leading-[46px]">{children}</h1>
    </header>
  );
}
