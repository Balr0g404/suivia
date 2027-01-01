import type { ReactNode } from 'react';

/** The single centred column a page is laid out in. */
export function Page({ children }: { children: ReactNode }) {
    return (
        <div className="mx-auto w-full max-w-[59.25rem] min-w-0 space-y-6 px-4 py-5 md:space-y-8 md:px-6 xl:py-10">
            {children}
        </div>
    );
}
