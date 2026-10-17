import { Skeleton } from '@/components/ui/skeleton';

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
    return (
        <div aria-hidden className="divide-y rounded-xl border bg-card">
            {Array.from({ length: rows }, (_, index) => (
                <div key={index} className="flex items-center gap-3 p-4">
                    <Skeleton className="size-9 rounded-full" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-3 w-1/3" />
                    </div>
                    <Skeleton className="h-4 w-14" />
                </div>
            ))}
        </div>
    );
}
