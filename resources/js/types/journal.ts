import type { Emotion } from '@/lib/emotions';
import type { Meal } from '@/lib/meals';

export type Nutrients = {
    protein: number | null;
    carbs: number | null;
    sugars: number | null;
    fat: number | null;
    saturated_fat: number | null;
    fiber: number | null;
    salt: number | null;
};

export type Entry = {
    id: number;
    name: string;
    brand: string | null;
    meal: Meal;
    emotion: Emotion | null;
    emotion_comment: string | null;
    eaten_at: string | null;
    quantity_g: number;
    kcal_per_100g: number;
    protein_per_100g: number | null;
    carbs_per_100g: number | null;
    sugars_per_100g: number | null;
    fat_per_100g: number | null;
    saturated_fat_per_100g: number | null;
    fiber_per_100g: number | null;
    salt_per_100g: number | null;
    food_id: number | null;
    kcal: number;
} & Nutrients;

export type EntryGroup = {
    meal: Meal;
    label: string;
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
} & Record<keyof Nutrients, MacroTotal>;

export type GoalProgress = {
    nutrient: keyof Nutrients;
    label: string;
    type: 'max' | 'min' | 'target';
    goal_g: number;
    total_g: number | null;
    partial: boolean;
    ratio: number | null;
    state: 'unknown' | 'under' | 'near' | 'reached' | 'over';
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
