import { EMOTIONS } from '@/lib/emotions';
import type { Emotion } from '@/lib/emotions';

type Props = {
    value: Emotion | null;
    onChange: (emotion: Emotion | null) => void;
};

/** Optional: tapping the chosen emotion again clears it. */
export function EmotionPicker({ value, onChange }: Props) {
    return (
        <div
            role="radiogroup"
            aria-label="Émotion"
            className="flex flex-wrap gap-2"
        >
            {EMOTIONS.map((emotion) => (
                <button
                    key={emotion.value}
                    type="button"
                    role="radio"
                    aria-checked={emotion.value === value}
                    onClick={() =>
                        onChange(emotion.value === value ? null : emotion.value)
                    }
                    className={`min-h-11 rounded-full border px-3 text-sm font-medium transition-colors ${
                        emotion.value === value
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'bg-background hover:bg-muted'
                    }`}
                >
                    <span aria-hidden>{emotion.emoji}</span> {emotion.label}
                </button>
            ))}
        </div>
    );
}
