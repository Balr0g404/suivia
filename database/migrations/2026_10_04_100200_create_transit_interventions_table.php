<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transit_interventions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('kind', 20);
            $table->date('starts_on');
            $table->date('ends_on')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'starts_on']);
        });

        DB::statement("ALTER TABLE transit_interventions ADD CONSTRAINT transit_interventions_kind_check CHECK (kind IN ('probiotic', 'medication', 'neurostimulation', 'other'))");
        DB::statement('ALTER TABLE transit_interventions ADD CONSTRAINT transit_interventions_dates_check CHECK (ends_on IS NULL OR ends_on >= starts_on)');
    }

    public function down(): void
    {
        Schema::dropIfExists('transit_interventions');
    }
};
