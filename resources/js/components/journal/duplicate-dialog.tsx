import { router } from '@inertiajs/react';
import { useState } from 'react';
import FoodEntryController from '@/actions/App/Http/Controllers/FoodEntryController';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Entry } from '@/types/journal';

type Props = {
    entry: Entry | null;
    today: string;
    onOpenChange: (open: boolean) => void;
};

export function DuplicateDialog({ entry, today, onOpenChange }: Props) {
    const [date, setDate] = useState(today);

    const duplicate = (target?: string) => {
        if (!entry) {
            return;
        }

        router.post(
            FoodEntryController.duplicate.url(entry.id),
            target ? { date: target } : {},
            { onSuccess: () => onOpenChange(false) },
        );
    };

    return (
        <Dialog open={entry !== null} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Dupliquer « {entry?.name} »</DialogTitle>
                    <DialogDescription>
                        Copie l’entrée vers un autre jour.
                    </DialogDescription>
                </DialogHeader>
                <Button onClick={() => duplicate()}>
                    Dupliquer vers aujourd’hui
                </Button>
                <div className="grid gap-2">
                    <Label htmlFor="duplicate-date">Ou vers le</Label>
                    <div className="flex gap-2">
                        <Input
                            id="duplicate-date"
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                        />
                        <Button
                            variant="outline"
                            disabled={!date}
                            onClick={() => duplicate(date)}
                        >
                            Dupliquer
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
