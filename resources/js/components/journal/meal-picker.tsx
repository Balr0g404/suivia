import { MEALS } from '@/lib/meals';
import type { Meal } from '@/lib/meals';

type Props = {
    value: Meal;
    onChange: (meal: Meal) => void;
};

export function MealPicker({ value, onChange }: Props) {
    return (
        <div
            role="radiogroup"
            aria-label="Repas"
            className="flex flex-wrap gap-2"
        >
            {MEALS.map((meal) => (
                <button
                    key={meal.value}
                    type="button"
                    role="radio"
                    aria-checked={meal.value === value}
                    onClick={() => onChange(meal.value)}
                    className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${
                        meal.value === value
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'bg-background hover:bg-muted'
                    }`}
                >
                    {meal.label}
                </button>
            ))}
        </div>
    );
}
