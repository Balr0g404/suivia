export type AdminUser = {
    id: number;
    name: string;
    email: string;
    is_admin: boolean;
    disabled_at: string | null;
    must_change_password: boolean;
    created_at: string | null;
    is_self: boolean;
};
