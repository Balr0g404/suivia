import { Form } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import UserController from '@/actions/App/Http/Controllers/Admin/UserController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordField } from './password-field';

export function CreateUserDialog({ passwordRules }: { passwordRules: string }) {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <UserPlus /> Nouvel utilisateur
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Nouvel utilisateur</DialogTitle>
                    <DialogDescription>
                        Le compte est actif immédiatement ; la personne doit
                        changer le mot de passe à sa première connexion.
                    </DialogDescription>
                </DialogHeader>
                {open && (
                    <Form
                        {...UserController.store.form()}
                        onSuccess={() => setOpen(false)}
                        className="space-y-4"
                    >
                        {({ processing, errors }) => (
                            <>
                                <div className="grid gap-2">
                                    <Label htmlFor="new-name">Nom</Label>
                                    <Input id="new-name" name="name" required />
                                    <InputError message={errors.name} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="new-email">E-mail</Label>
                                    <Input
                                        id="new-email"
                                        name="email"
                                        type="email"
                                        required
                                    />
                                    <InputError message={errors.email} />
                                </div>
                                <PasswordField
                                    id="new-password"
                                    error={errors.password}
                                    passwordRules={passwordRules}
                                />
                                <label className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
                                    <span>Administrateur</span>
                                    <input
                                        type="checkbox"
                                        name="is_admin"
                                        value="1"
                                        className="size-5"
                                    />
                                </label>
                                <InputError message={errors.is_admin} />
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full"
                                >
                                    Créer le compte
                                </Button>
                            </>
                        )}
                    </Form>
                )}
            </DialogContent>
        </Dialog>
    );
}
