import { Head, router, usePage } from '@inertiajs/react';
import { MoreVertical } from 'lucide-react';
import { useState } from 'react';
import UserController from '@/actions/App/Http/Controllers/Admin/UserController';
import { CreateUserDialog } from '@/components/admin/create-user-dialog';
import { ResetPasswordDialog } from '@/components/admin/reset-password-dialog';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { index } from '@/routes/admin/users';
import type { AdminUser } from '@/types/admin';

type Props = {
    users: AdminUser[];
    passwordRules: string;
};

export default function AdminUsers({ users, passwordRules }: Props) {
    const [resetting, setResetting] = useState<AdminUser | null>(null);
    const errors = usePage().props.errors as Record<string, string>;

    const act = (visit: () => void) => visit();

    return (
        <>
            <Head title="Utilisateurs" />

            <div className="mx-auto w-full max-w-4xl space-y-6 p-4 md:p-6">
                <PageHeader
                    title="Utilisateurs"
                    actions={<CreateUserDialog passwordRules={passwordRules} />}
                />

                {errors.user && (
                    <p
                        role="alert"
                        className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
                    >
                        {errors.user}
                    </p>
                )}

                <ul className="divide-y rounded-lg border">
                    {users.map((user) => (
                        <li
                            key={user.id}
                            className="flex items-center gap-3 p-3"
                        >
                            <div className="min-w-0 flex-1">
                                <p className="flex flex-wrap items-center gap-2 font-medium">
                                    <span className="[overflow-wrap:anywhere]">
                                        {user.name}
                                    </span>
                                    {user.is_self && (
                                        <Badge variant="outline">Vous</Badge>
                                    )}
                                    {user.is_admin && (
                                        <Badge>Administrateur</Badge>
                                    )}
                                    {user.disabled_at && (
                                        <Badge variant="destructive">
                                            Désactivé
                                        </Badge>
                                    )}
                                    {user.must_change_password && (
                                        <Badge variant="outline">
                                            Mot de passe à changer
                                        </Badge>
                                    )}
                                </p>
                                <p className="text-sm [overflow-wrap:anywhere] text-muted-foreground">
                                    {user.email}
                                </p>
                            </div>
                            {!user.is_self && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-11 shrink-0"
                                            aria-label={`Actions pour ${user.name}`}
                                        >
                                            <MoreVertical />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem
                                            onSelect={() => setResetting(user)}
                                        >
                                            Nouveau mot de passe temporaire
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onSelect={() =>
                                                act(() =>
                                                    router.patch(
                                                        UserController.updateRole.url(
                                                            user.id,
                                                        ),
                                                        {
                                                            is_admin:
                                                                !user.is_admin,
                                                        },
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    ),
                                                )
                                            }
                                        >
                                            {user.is_admin
                                                ? 'Retirer le rôle administrateur'
                                                : 'Passer administrateur'}
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onSelect={() =>
                                                act(() =>
                                                    router.post(
                                                        user.disabled_at
                                                            ? UserController.enable.url(
                                                                  user.id,
                                                              )
                                                            : UserController.disable.url(
                                                                  user.id,
                                                              ),
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    ),
                                                )
                                            }
                                        >
                                            {user.disabled_at
                                                ? 'Réactiver'
                                                : 'Désactiver'}
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            variant="destructive"
                                            onSelect={() => {
                                                if (
                                                    window.confirm(
                                                        `Supprimer définitivement « ${user.name} » et toutes ses données ?`,
                                                    )
                                                ) {
                                                    router.delete(
                                                        UserController.destroy.url(
                                                            user.id,
                                                        ),
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    );
                                                }
                                            }}
                                        >
                                            Supprimer
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </li>
                    ))}
                </ul>
            </div>

            <ResetPasswordDialog
                user={resetting}
                passwordRules={passwordRules}
                onOpenChange={(open) => !open && setResetting(null)}
            />
        </>
    );
}

AdminUsers.layout = {
    breadcrumbs: [{ title: 'Utilisateurs', href: index() }],
};
