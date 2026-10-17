export type StatsPeriodProps = {
    key: '7' | '30' | '90' | '12m' | 'custom';
    from: string;
    to: string;
    days: number;
};

export type StatsDay = {
    date: string;
    kcal: number | null;
    entries: number;
    budget: number | null;
};

export type StatsSummary = {
    window_days: number;
    tracked_days: number;
    untracked_days: number;
    avg_kcal: number | null;
    min: { date: string; kcal: number } | null;
    max: { date: string; kcal: number } | null;
    days_over: number;
    days_with_budget: number;
    cumulative_gap: number | null;
    avg_budget: number | null;
};

export type MacroStat = {
    total: number | null;
    counted: number;
    partial: boolean;
    days_with_macro: number;
    avg_per_day: number | null;
};

export type MacrosProps = {
    entries_count: number;
    protein: MacroStat;
    carbs: MacroStat;
    sugars: MacroStat;
    fat: MacroStat;
    saturated_fat: MacroStat;
    fiber: MacroStat;
    salt: MacroStat;
};

export type FoodRow = {
    name: string;
    occurrences: number;
    total_g: number;
    total_kcal: number;
    density: number;
};

export type FoodsProps = {
    by_kcal: FoodRow[];
    by_frequency: FoodRow[];
    by_density: FoodRow[];
};

export type MealLabel = {
    meal: string;
    label: string;
    total_kcal: number;
    entries: number;
    days: number;
    avg_per_tracked_day: number | null;
};

export type MealDay = {
    date: string;
    meal: string;
    label: string;
    kcal: number;
};

export type MealsProps = { labels: MealLabel[]; days: MealDay[] };

export type MonthRow = {
    month: string;
    total_kcal: number;
    tracked_days: number;
    avg_per_tracked_day: number;
};

export type StatsProps = {
    period: StatsPeriodProps;
    summary: StatsSummary;
    series: StatsDay[];
    macros: MacrosProps;
    foods: FoodsProps;
    meals: MealsProps;
    months: MonthRow[];
};
