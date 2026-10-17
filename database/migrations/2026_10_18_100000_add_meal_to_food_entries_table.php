<?php

use App\Enums\Meal;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('food_entries', function (Blueprint $table) {
            $table->string('meal', 16)->default(Meal::Autre->value)->after('eaten_at');
        });

        DB::table('food_entries')
            ->whereNotNull('label')
            ->select('label')
            ->distinct()
            ->pluck('label')
            ->each(function (string $label) {
                $meal = Meal::fromLabel($label);

                if ($meal !== Meal::Autre) {
                    DB::table('food_entries')->where('label', $label)->update(['meal' => $meal->value]);
                }
            });
    }

    public function down(): void
    {
        Schema::table('food_entries', function (Blueprint $table) {
            $table->dropColumn('meal');
        });
    }
};
