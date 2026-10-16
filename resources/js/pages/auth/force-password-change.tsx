import { Form, Head } from '@inertiajs/react';
import PasswordChangeController from '@/actions/App/Http/Controllers/PasswordChangeController';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

export default function ForcePasswordChange({
    passwordRules,
}: {
    passwordRules: string;
}) {
    return (
        <>
            <Head title="Nouveau mot de passe" />

            <Form
                {...PasswordChangeController.update.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                className="grid gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-2">
                            <Label htmlFor="password">
                                Nouveau mot de passe
                            </Label>
                            <PasswordInput
                                id="password"
                                name="password"
                                required
                                autoFocus
                                autoComplete="new-password"
                                passwordrules={passwordRules}
                            />
                            <InputError message={errors.password} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="password_confirmation">
                                Confirmer le mot de passe
                            </Label>
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                required
                                autoComplete="new-password"
                            />
                            <InputError
                                message={errors.password_confirmation}
                            />
                        </div>
                        <Button type="submit" disabled={processing}>
                            {processing && <Spinner />}
                            Enregistrer et continuer
                        </Button>
                    </>
                )}
            </Form>
        </>
    );
}

ForcePasswordChange.layout = {
    title: 'Choisissez votre mot de passe',
    description:
        'Votre mot de passe a été défini par un administrateur. Choisissez-en un nouveau pour continuer.',
};
