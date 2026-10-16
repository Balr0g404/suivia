import { Form } from '@inertiajs/react';
import UserController from '@/actions/App/Http/Controllers/Admin/UserController';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { AdminUser } from '@/types/admin';
import { PasswordField } from './password-field';

type Props = {
    user: AdminUser | null;
    passwordRules: string;
    onOpenChange: (open: boolean) => void;
};

export function ResetPasswordDialog({
    user,
    passwordRules,
    onOpenChange,
}: Props) {
    return (
        <Dialog open={user !== null} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>
                        Nouveau mot de passe pour {user?.name}
                    </DialogTitle>
                    <DialogDescription>
                        Il remplace l’actuel ; la personne devra le changer à sa
                        prochaine connexion.
                    </DialogDescription>
                </DialogHeader>
                {user && (
                    <Form
                        key={user.id}
                        {...UserController.resetPassword.form(user.id)}
                        onSuccess={() => onOpenChange(false)}
                        className="space-y-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                <PasswordField
                                    id="reset-password"
                                    error={errors.password}
                                    passwordRules={passwordRules}
                                />
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full"
                                >
                                    Enregistrer
                                </Button>
                            </>
                        )}
                    </Form>
                )}
            </DialogContent>
        </Dialog>
    );
}
