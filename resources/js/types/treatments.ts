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
