import type { InertiaLinkProps } from '@inertiajs/react';
import { Link, router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export type DateNavHref = NonNullable<InertiaLinkProps['href']>;

type Props = {
    hrefFor: (date: string) => DateNavHref;
    date: string;
    prevDate: string;
    nextDate: string;
    today: string;
};

export function DateNav({ date, prevDate, nextDate, today, hrefFor }: Props) {
    return (
        <nav
            aria-label="Navigation par jour"
            className="flex min-w-0 flex-wrap items-center gap-2"
        >
            <Button
                asChild
                variant="outline"
                size="icon"
                className="size-11 shrink-0"
                aria-label="Jour précédent"
            >
                <Link href={hrefFor(prevDate)}>
                    <ChevronLeft />
                </Link>
            </Button>
            <Input
                type="date"
                value={date}
                aria-label="Choisir une date"
                className="h-11 w-auto min-w-0 tabular-nums"
                onChange={(event) => {
                    if (event.target.value) {
                        router.visit(hrefFor(event.target.value));
                    }
                }}
            />
            <Button
                asChild
                variant="outline"
                size="icon"
                className="size-11 shrink-0"
                aria-label="Jour suivant"
            >
                <Link href={hrefFor(nextDate)}>
                    <ChevronRight />
                </Link>
            </Button>
            {date !== today && (
                <Button asChild variant="ghost" className="min-h-11">
                    <Link href={hrefFor(today)}>Aujourd’hui</Link>
                </Button>
            )}
        </nav>
    );
}
