<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('weight_goals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->decimal('target_weight_kg', 4, 1);
            $table->decimal('start_weight_kg', 4, 1);
            $table->date('start_date');
            $table->date('target_date')->nullable();
            $table->timestamp('achieved_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        DB::statement(
            'CREATE UNIQUE INDEX weight_goals_one_active_per_user ON weight_goals (user_id) WHERE is_active'
        );
    }

    public function down(): void
    {
        Schema::dropIfExists('weight_goals');
    }
};
