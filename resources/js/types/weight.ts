export type WeightPoint = { date: string; weight_kg: number };

export type WeightEntryRow = {
    id: number;
    date: string;
    weight_kg: number;
    delta_kg: number | null;
};

export type WeightLatest = {
    date: string;
    weight_kg: number;
    days_ago: number;
};

export type WeightSummaryProps = {
    count: number;
    first: WeightPoint | null;
    last: WeightPoint | null;
    change_kg: number | null;
    min: WeightPoint | null;
    max: WeightPoint | null;
    avg_kg: number | null;
};

export type BmiProps = {
    value: number;
    category:
        | 'underweight'
        | 'normal'
        | 'overweight'
        | 'obese_1'
        | 'obese_2'
        | 'obese_3';
    label: string;
};

export type WeightGoalProps = {
    id: number;
    direction: 'loss' | 'gain';
    start_kg: number;
    start_date: string;
    target_kg: number;
    target_date: string | null;
    current_kg: number;
    progress_percent: number;
    remaining_kg: number;
    achieved: boolean;
    achieved_at: string | null;
    days_left: number | null;
    required_pace_kg_per_week: number | null;
    overdue: boolean;
};

export type WeightPeriodProps = {
    key: '30' | '90' | '12m' | 'all';
    from: string;
    to: string;
    days: number;
};

export type WeightProps = {
    today: string;
    period: WeightPeriodProps;
    latest: WeightLatest | null;
    summary: WeightSummaryProps;
    series: WeightPoint[];
    entries: WeightEntryRow[];
    height_cm: number | null;
    bmi: BmiProps | null;
    goal: WeightGoalProps | null;
};
