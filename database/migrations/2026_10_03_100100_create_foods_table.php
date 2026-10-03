<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('foods', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->decimal('kcal_per_100g', 6, 2);
            $table->decimal('protein_per_100g', 6, 2)->nullable();
            $table->decimal('carbs_per_100g', 6, 2)->nullable();
            $table->decimal('fat_per_100g', 6, 2)->nullable();
            $table->string('off_barcode', 32)->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('foods');
    }
};
