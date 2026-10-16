<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class CreateAdmin extends Command
{
    protected $signature = 'app:create-admin
        {email : E-mail du compte}
        {--name= : Nom affiché}
        {--password= : Mot de passe (demandé sinon)}';

    protected $description = 'Crée un administrateur ou promeut un compte existant';

    public function handle(): int
    {
        $email = Str::lower(trim((string) $this->argument('email')));

        if (Validator::make(['email' => $email], ['email' => ['required', 'email', 'max:255']])->fails()) {
            $this->error('E-mail invalide.');

            return self::FAILURE;
        }

        $user = User::query()->where('email', $email)->first();

        if ($user === null) {
            $password = (string) ($this->option('password') ?: $this->secret('Mot de passe'));
            $validator = Validator::make(
                ['password' => $password],
                ['password' => ['required', 'string', Password::default()]],
            );

            if ($validator->fails()) {
                foreach ($validator->errors()->all() as $message) {
                    $this->error($message);
                }

                return self::FAILURE;
            }

            $user = (new User)->forceFill([
                'name' => (string) ($this->option('name') ?: Str::before($email, '@')),
                'email' => $email,
                'password' => $password,
            ]);
        }

        $user->forceFill([
            'is_admin' => true,
            'disabled_at' => null,
            'email_verified_at' => $user->email_verified_at ?? now(),
        ])->save();

        $this->info("{$email} est administrateur.");

        return self::SUCCESS;
    }
}
