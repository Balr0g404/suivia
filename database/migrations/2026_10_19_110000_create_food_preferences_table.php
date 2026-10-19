<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('food_preferences', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('food_group', 24);
            $table->string('kind', 16);
            $table->text('content');
            $table->timestamps();

            $table->unique(['user_id', 'food_group', 'kind']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('food_preferences');
    }
};
