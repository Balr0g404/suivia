<?php

namespace App\Models;

use App\Enums\Module;
use App\Rules\PushServiceEndpoint;
use App\Services\TreatmentSlotDefaults;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use NotificationChannels\WebPush\HasPushSubscriptions;
use NotificationChannels\WebPush\PushSubscription;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property int|null $height_cm
 * @property string $night_starts_at
 * @property string $night_ends_at
 * @property bool $is_admin
 * @property bool $must_change_password
 * @property bool $hide_medication_names
 * @property list<string>|null $enabled_modules Null means every module is enabled.
 * @property Carbon|null $disabled_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'height_cm'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasPushSubscriptions, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * In-memory defaults mirroring the column defaults, so a freshly created
     * instance matches what the database would return.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'night_starts_at' => '23:00:00',
        'night_ends_at' => '07:00:00',
        'is_admin' => false,
        'must_change_password' => false,
    ];

    protected static function booted(): void
    {
        static::created(fn (User $user) => TreatmentSlotDefaults::seed($user));
    }

    /**
     * @return HasMany<TreatmentSlot, $this>
     */
    public function treatmentSlots(): HasMany
    {
        return $this->hasMany(TreatmentSlot::class);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'height_cm' => 'integer',
            'is_admin' => 'boolean',
            'must_change_password' => 'boolean',
            'hide_medication_names' => 'boolean',
            'enabled_modules' => 'array',
            'disabled_at' => 'datetime',
        ];
    }

    /**
     * Modules this user switched on; every module until they choose otherwise.
     *
     * @return list<string>
     */
    public function enabledModules(): array
    {
        if ($this->enabled_modules === null) {
            return Module::values();
        }

        return array_values(array_intersect(Module::values(), $this->enabled_modules));
    }

    /**
     * Users who have this module on (every user until they choose otherwise).
     *
     * @param  Builder<User>  $query
     */
    #[Scope]
    protected function withModule(Builder $query, Module $module): void
    {
        $query->where(fn (Builder $users) => $users
            ->whereNull('users.enabled_modules')
            ->orWhereRaw('users.enabled_modules::jsonb @> ?::jsonb', [json_encode([$module->value])]));
    }

    public function hasModule(Module $module): bool
    {
        return in_array($module->value, $this->enabledModules(), true);
    }

    public function isDisabled(): bool
    {
        return $this->disabled_at !== null;
    }

    public static function activeAdminCount(): int
    {
        return static::query()->where('is_admin', true)->whereNull('disabled_at')->count();
    }

    public function isLastActiveAdmin(): bool
    {
        return $this->is_admin && ! $this->isDisabled() && static::activeAdminCount() === 1;
    }

    /**
     * @return HasMany<CalorieBudget, $this>
     */
    public function calorieBudgets(): HasMany
    {
        return $this->hasMany(CalorieBudget::class);
    }

    /**
     * @return HasMany<NutrientGoal, $this>
     */
    public function nutrientGoals(): HasMany
    {
        return $this->hasMany(NutrientGoal::class);
    }

    /**
     * @return HasMany<Food, $this>
     */
    public function foods(): HasMany
    {
        return $this->hasMany(Food::class);
    }

    /**
     * @return HasMany<FoodPreference, $this>
     */
    public function foodPreferences(): HasMany
    {
        return $this->hasMany(FoodPreference::class);
    }

    /**
     * @return HasMany<FoodEntry, $this>
     */
    public function foodEntries(): HasMany
    {
        return $this->hasMany(FoodEntry::class);
    }

    /**
     * @return HasMany<WeightEntry, $this>
     */
    public function weightEntries(): HasMany
    {
        return $this->hasMany(WeightEntry::class);
    }

    /**
     * @return HasMany<WeightGoal, $this>
     */
    public function weightGoals(): HasMany
    {
        return $this->hasMany(WeightGoal::class);
    }

    /**
     * @return HasMany<TransitEvent, $this>
     */
    public function transitEvents(): HasMany
    {
        return $this->hasMany(TransitEvent::class);
    }

    /**
     * @return HasMany<TransitIntervention, $this>
     */
    public function transitInterventions(): HasMany
    {
        return $this->hasMany(TransitIntervention::class);
    }

    /**
     * @return HasMany<TransitExcludedDay, $this>
     */
    public function transitExcludedDays(): HasMany
    {
        return $this->hasMany(TransitExcludedDay::class);
    }

    /**
     * @return HasMany<Treatment, $this>
     */
    public function treatments(): HasMany
    {
        return $this->hasMany(Treatment::class);
    }

    /**
     * The devices to notify, without those stored before endpoints were checked.
     *
     * @return Collection<array-key, PushSubscription>
     */
    public function routeNotificationForWebPush(): Collection
    {
        return $this->pushSubscriptions
            ->filter(fn (PushSubscription $subscription): bool => PushServiceEndpoint::allows($subscription->endpoint))
            ->values();
    }
}
