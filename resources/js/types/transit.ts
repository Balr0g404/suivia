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

export type InterventionKind =
    | 'probiotic'
    | 'medication'
    | 'neurostimulation'
    | 'other';

export type InterventionStatus = 'planned' | 'active' | 'ended';

export type Intervention = {
    id: number;
    name: string;
    kind: InterventionKind;
    starts_on: string;
    ends_on: string | null;
    notes: string | null;
    status: InterventionStatus;
};

export type Mean = { total: number; avg: number | null; sd: number | null };

export type TransitStatsSummary = {
    window_days: number;
    tracked_days: number;
    excluded_days: number;
    untracked_days: number;
    voids: Mean;
    stools: Mean;
    nocturias_avg: number | null;
    urgent_episodes_avg: number | null;
    leaks_avg: number | null;
    urgency_avg: number | null;
    day_interval_min: number | null;
    night_interval_min: number | null;
    bristol_avg: number | null;
    normal_share: number | null;
    urgent_share: number | null;
    pain_share: number | null;
    blood_share: number | null;
};

export type TransitSeriesDay = {
    date: string;
    tracked: boolean;
    excluded: boolean;
    voids: number;
    nocturias: number;
    stools: number;
};

export type InterventionBand = {
    id: number;
    name: string;
    from: string;
    to: string;
};

export type InterventionRef = {
    id: number;
    name: string;
    kind: InterventionKind;
    starts_on: string;
    ends_on: string | null;
};

export type Delta = {
    base: number | null;
    value: number | null;
    abs: number | null;
    pct: number | null;
};

export type ComparisonWindow = {
    from: string;
    to: string;
    summary: TransitStatsSummary;
} | null;

export type ComparisonProps = {
    intervention: InterventionRef;
    before_days: number;
    windows: {
        before: ComparisonWindow;
        during: ComparisonWindow;
        after: ComparisonWindow;
    };
    deltas: {
        during: Record<string, Delta>;
        after: Record<string, Delta>;
    };
    low_data: { before: boolean; during: boolean; after: boolean };
    overlaps: { id: number; name: string }[];
};

export type TransitStatsProps = {
    period: {
        key: '7' | '30' | '90' | 'custom';
        from: string;
        to: string;
        days: number;
    };
    summary: TransitStatsSummary;
    series: TransitSeriesDay[];
    interventions: InterventionRef[];
    bands: InterventionBand[];
    before_days: number;
    selected: number | null;
    comparison: ComparisonProps | null;
};
