<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('nutrient_goals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('nutrient', 24);
            $table->string('type', 8);
            $table->decimal('amount_g', 7, 2);
            $table->timestamps();

            $table->unique(['user_id', 'nutrient']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('nutrient_goals');
    }
};
