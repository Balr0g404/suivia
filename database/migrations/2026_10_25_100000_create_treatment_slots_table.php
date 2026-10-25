<?php

use App\Services\TreatmentSlotDefaults;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('treatment_slots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name', 40);
            $table->string('time', 5);
            $table->timestamps();

            $table->index(['user_id', 'time']);
        });

        DB::statement("ALTER TABLE treatment_slots ADD CONSTRAINT treatment_slots_time_check CHECK (time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')");
        DB::statement('CREATE UNIQUE INDEX treatment_slots_user_name_unique ON treatment_slots (user_id, lower(name))');

        Schema::table('treatment_times', function (Blueprint $table) {
            $table->foreignId('slot_id')->nullable()->constrained('treatment_slots')->nullOnDelete();
        });

        Schema::table('treatments', function (Blueprint $table) {
            $table->unsignedInteger('min_interval_minutes')->nullable();
        });

        DB::statement('ALTER TABLE treatments ADD CONSTRAINT treatments_min_interval_check CHECK (min_interval_minutes IS NULL OR min_interval_minutes BETWEEN 5 AND 10080)');

        // Existing users get the default slots, and each time of day goes into the slot that fits its hour.
        DB::table('users')->orderBy('id')->pluck('id')->each(fn (int $userId) => TreatmentSlotDefaults::insertFor($userId));

        $slots = DB::table('treatment_slots')->get(['id', 'user_id', 'name'])->keyBy(fn (object $slot): string => $slot->user_id.'|'.$slot->name);

        DB::table('treatment_times')
            ->join('treatments', 'treatments.id', '=', 'treatment_times.treatment_id')
            ->get(['treatment_times.id', 'treatment_times.time', 'treatments.user_id'])
            ->each(function (object $time) use ($slots): void {
                $slot = $slots->get($time->user_id.'|'.TreatmentSlotDefaults::nameForTime($time->time));

                if ($slot !== null) {
                    DB::table('treatment_times')->where('id', $time->id)->update(['slot_id' => $slot->id]);
                }
            });
    }

    public function down(): void
    {
        DB::statement('ALTER TABLE treatments DROP CONSTRAINT treatments_min_interval_check');

        Schema::table('treatments', function (Blueprint $table) {
            $table->dropColumn('min_interval_minutes');
        });

        Schema::table('treatment_times', function (Blueprint $table) {
            $table->dropConstrainedForeignId('slot_id');
        });

        Schema::dropIfExists('treatment_slots');
    }
};
