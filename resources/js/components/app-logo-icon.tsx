import { cn } from '@/lib/utils';

/** The Suivia app icon (rounded tile with the pictogram). */
export default function AppLogoIcon({ className }: { className?: string }) {
    return (
        <img
            src="/icon-192.png"
            alt=""
            aria-hidden="true"
            width={192}
            height={192}
            className={cn('rounded-[22.5%]', className)}
        />
    );
}
