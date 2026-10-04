export type TransitType = 'void' | 'stool';

export type TransitEvent = {
    id: number;
    type: TransitType;
    occurred_at: string;
    time: string;
    comment: string | null;
    urgency_level: number | null;
    leak: boolean | null;
    asleep: boolean | null;
    bristol: number | null;
    stool_urgent: boolean | null;
    straining_or_pain: boolean | null;
    blood: boolean | null;
};

export type TransitSummary = {
    voids: number;
    nocturias: number;
    stools: number;
};

export type NightWindow = {
    starts_at: string;
    ends_at: string;
};
