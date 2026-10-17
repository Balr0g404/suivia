<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const NEW_COLUMNS = ['sugars_per_100g', 'saturated_fat_per_100g', 'fiber_per_100g', 'salt_per_100g'];

    public function up(): void
    {
        Schema::table('foods', function (Blueprint $table) {
            $table->renameColumn('off_barcode', 'barcode');
            $table->string('brand', 120)->nullable()->after('name');
            $table->string('source', 16)->default('manual')->after('barcode');
            foreach (self::NEW_COLUMNS as $column) {
                $table->decimal($column, 6, 2)->nullable();
            }
        });

        Schema::table('food_entries', function (Blueprint $table) {
            foreach (self::NEW_COLUMNS as $column) {
                $table->decimal($column, 6, 2)->nullable();
            }
        });

        DB::statement('CREATE UNIQUE INDEX foods_user_barcode_unique ON foods (user_id, barcode) WHERE barcode IS NOT NULL');
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS foods_user_barcode_unique');

        Schema::table('food_entries', function (Blueprint $table) {
            $table->dropColumn(self::NEW_COLUMNS);
        });

        Schema::table('foods', function (Blueprint $table) {
            $table->dropColumn([...self::NEW_COLUMNS, 'brand', 'source']);
            $table->renameColumn('barcode', 'off_barcode');
        });
    }
};
