<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('food_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->time('eaten_at')->nullable();
            $table->string('label')->nullable();
            $table->string('name');
            $table->decimal('quantity_g', 7, 2);
            $table->decimal('kcal_per_100g', 6, 2);
            $table->decimal('protein_per_100g', 6, 2)->nullable();
            $table->decimal('carbs_per_100g', 6, 2)->nullable();
            $table->decimal('fat_per_100g', 6, 2)->nullable();
            $table->foreignId('food_id')->nullable()->constrained('foods')->nullOnDelete();
            $table->timestamps();

            $table->index(['user_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('food_entries');
    }
};
