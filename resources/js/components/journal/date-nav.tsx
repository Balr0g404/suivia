import { Link, router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { show } from '@/routes/journal';

type Props = {
    date: string;
    prevDate: string;
    nextDate: string;
    today: string;
};

export function DateNav({ date, prevDate, nextDate, today }: Props) {
    return (
        <nav
            aria-label="Navigation par jour"
            className="flex flex-wrap items-center gap-2"
        >
            <Button
                asChild
                variant="outline"
                size="icon"
                aria-label="Jour précédent"
            >
                <Link href={show(prevDate)}>
                    <ChevronLeft />
                </Link>
            </Button>
            <Input
                type="date"
                value={date}
                aria-label="Choisir une date"
                className="w-auto"
                onChange={(event) => {
                    if (event.target.value) {
                        router.visit(show(event.target.value));
                    }
                }}
            />
            <Button
                asChild
                variant="outline"
                size="icon"
                aria-label="Jour suivant"
            >
                <Link href={show(nextDate)}>
                    <ChevronRight />
                </Link>
            </Button>
            {date !== today && (
                <Button asChild variant="ghost">
                    <Link href={show(today)}>Aujourd’hui</Link>
                </Button>
            )}
        </nav>
    );
}
