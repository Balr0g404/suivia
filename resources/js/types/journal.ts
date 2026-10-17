export type Entry = {
    id: number;
    name: string;
    label: string | null;
    eaten_at: string | null;
    quantity_g: number;
    kcal_per_100g: number;
    protein_per_100g: number | null;
    carbs_per_100g: number | null;
    fat_per_100g: number | null;
    food_id: number | null;
    kcal: number;
    protein: number | null;
    carbs: number | null;
    fat: number | null;
};

export type EntryGroup = {
    label: string | null;
    entries: Entry[];
};

export type MacroTotal = {
    total: number | null;
    counted: number;
    partial: boolean;
};

export type DayTotals = {
    kcal: number;
    entries_count: number;
    protein: MacroTotal;
    carbs: MacroTotal;
    fat: MacroTotal;
};

export type BudgetSummary = {
    kcal: number | null;
    consumed: number;
    remaining: number | null;
    ratio: number | null;
    status: 'none' | 'under' | 'near' | 'over';
};

export type FoodItem = {
    id: number;
    name: string;
    brand: string | null;
    barcode: string | null;
    source: 'manual' | 'scan' | 'off';
    kcal_per_100g: number;
    protein_per_100g: number | null;
    carbs_per_100g: number | null;
    sugars_per_100g: number | null;
    fat_per_100g: number | null;
    saturated_fat_per_100g: number | null;
    fiber_per_100g: number | null;
    salt_per_100g: number | null;
};
