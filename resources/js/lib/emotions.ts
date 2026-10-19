export type Emotion =
    | 'joie'
    | 'calme'
    | 'fatigue'
    | 'ennui'
    | 'stress'
    | 'tristesse'
    | 'colere'
    | 'anxiete'
    | 'culpabilite'
    | 'autre';

export const EMOTION_COMMENT_MAX = 300;

export const EMOTIONS: { value: Emotion; label: string; emoji: string }[] = [
    { value: 'joie', label: 'Joie', emoji: '😊' },
    { value: 'calme', label: 'Calme', emoji: '😌' },
    { value: 'fatigue', label: 'Fatigue', emoji: '😴' },
    { value: 'ennui', label: 'Ennui', emoji: '😐' },
    { value: 'stress', label: 'Stress', emoji: '😣' },
    { value: 'tristesse', label: 'Tristesse', emoji: '😢' },
    { value: 'colere', label: 'Colère', emoji: '😠' },
    { value: 'anxiete', label: 'Anxiété', emoji: '😟' },
    { value: 'culpabilite', label: 'Culpabilité', emoji: '😔' },
    { value: 'autre', label: 'Autre', emoji: '💭' },
];

export const emotionOf = (value: Emotion | null) =>
    EMOTIONS.find((emotion) => emotion.value === value) ?? null;
