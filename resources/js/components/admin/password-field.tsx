import { Copy, Dices } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { generatePassword } from '@/lib/password';

type Props = {
    id: string;
    error?: string;
    passwordRules: string;
};

export function PasswordField({ id, error, passwordRules }: Props) {
    const [value, setValue] = useState('');
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    return (
        <div className="grid gap-2">
            <Label htmlFor={id}>Mot de passe temporaire</Label>
            <div className="flex gap-2">
                <Input
                    id={id}
                    name="password"
                    type="text"
                    required
                    autoComplete="off"
                    passwordrules={passwordRules}
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    className="font-mono"
                />
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Générer un mot de passe"
                    onClick={() => setValue(generatePassword())}
                >
                    <Dices />
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Copier le mot de passe"
                    disabled={value === ''}
                    onClick={copy}
                >
                    <Copy />
                </Button>
            </div>
            <p className="text-xs text-muted-foreground" aria-live="polite">
                {copied
                    ? 'Copié.'
                    : 'Communiquez-le à la personne : elle devra le changer à sa première connexion.'}
            </p>
            <InputError message={error} />
        </div>
    );
}
