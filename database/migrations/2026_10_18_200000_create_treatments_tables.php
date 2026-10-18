<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('treatments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name', 120);
            $table->string('dose', 120)->nullable();
            $table->text('notes')->nullable();
            $table->string('schedule', 20)->default('daily');
            $table->json('weekdays')->nullable();
            $table->unsignedSmallInteger('interval_days')->nullable();
            $table->date('starts_on');
            $table->date('ends_on')->nullable();
            $table->boolean('paused')->default(false);
            $table->boolean('remind')->default(true);
            $table->unsignedSmallInteger('reminder_delay_minutes')->default(0);
            $table->timestamps();

            $table->index(['user_id', 'paused']);
        });

        DB::statement("ALTER TABLE treatments ADD CONSTRAINT treatments_schedule_check CHECK (schedule IN ('daily', 'weekdays', 'interval', 'as_needed'))");
        DB::statement('ALTER TABLE treatments ADD CONSTRAINT treatments_dates_check CHECK (ends_on IS NULL OR ends_on >= starts_on)');
        DB::statement('ALTER TABLE treatments ADD CONSTRAINT treatments_delay_check CHECK (reminder_delay_minutes BETWEEN 0 AND 720)');

        Schema::create('treatment_times', function (Blueprint $table) {
            $table->id();
            $table->foreignId('treatment_id')->constrained()->cascadeOnDelete();
            $table->string('time', 5);
            $table->string('dose', 120)->nullable();
            $table->timestamps();

            $table->unique(['treatment_id', 'time']);
        });

        DB::statement("ALTER TABLE treatment_times ADD CONSTRAINT treatment_times_time_check CHECK (time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')");

        Schema::create('treatment_doses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('treatment_id')->constrained()->cascadeOnDelete();
            $table->foreignId('treatment_time_id')->nullable()->constrained()->nullOnDelete();
            $table->timestampTz('due_at')->nullable();
            $table->string('status', 10)->default('pending');
            $table->timestampTz('taken_at')->nullable();
            $table->timestampTz('notified_at')->nullable();
            $table->timestamps();

            $table->unique(['treatment_time_id', 'due_at']);
            $table->index(['user_id', 'due_at']);
            $table->index(['status', 'due_at']);
        });

        DB::statement("ALTER TABLE treatment_doses ADD CONSTRAINT treatment_doses_status_check CHECK (status IN ('pending', 'taken', 'skipped'))");
    }

    public function down(): void
    {
        Schema::dropIfExists('treatment_doses');
        Schema::dropIfExists('treatment_times');
        Schema::dropIfExists('treatments');
    }
};
