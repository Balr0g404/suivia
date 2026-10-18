export type Schedule = 'daily' | 'weekdays' | 'interval' | 'as_needed';

export type TreatmentTimeSlot = { time: string; dose: string | null };

export type Treatment = {
    id: number;
    name: string;
    dose: string | null;
    notes: string | null;
    schedule: Schedule;
    weekdays: number[] | null;
    interval_days: number | null;
    starts_on: string;
    ends_on: string | null;
    paused: boolean;
    remind: boolean;
    reminder_delay_minutes: number;
    times: TreatmentTimeSlot[];
    status: 'active' | 'paused' | 'planned' | 'ended';
};

export type DoseStatus = 'pending' | 'taken' | 'skipped';

export type Dose = {
    id: number;
    treatment_id: number;
    name: string;
    dose: string | null;
    time: string;
    status: DoseStatus;
    taken_at: string | null;
    taken_time: string | null;
    overdue: boolean;
};

export type DoseSummary = {
    expected: number;
    taken: number;
    skipped: number;
    pending: number;
};

export type AsNeeded = {
    id: number;
    name: string;
    dose: string | null;
    intakes: { id: number; time: string }[];
};
