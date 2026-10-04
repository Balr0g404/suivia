<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transit_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type', 10);
            $table->timestampTz('occurred_at');
            $table->text('comment')->nullable();
            $table->smallInteger('urgency_level')->nullable();
            $table->boolean('leak')->nullable();
            $table->boolean('asleep')->nullable();
            $table->smallInteger('bristol')->nullable();
            $table->boolean('stool_urgent')->nullable();
            $table->boolean('straining_or_pain')->nullable();
            $table->boolean('blood')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'occurred_at']);
        });

        DB::statement("ALTER TABLE transit_events ADD CONSTRAINT transit_events_type_check CHECK (type IN ('void', 'stool'))");

        DB::statement(<<<'SQL'
            ALTER TABLE transit_events ADD CONSTRAINT transit_events_void_fields_check CHECK (
                type <> 'void' OR (
                    urgency_level IS NOT NULL AND urgency_level BETWEEN 0 AND 4
                    AND leak IS NOT NULL
                    AND asleep IS NOT NULL
                    AND bristol IS NULL
                    AND stool_urgent IS NULL
                    AND straining_or_pain IS NULL
                    AND blood IS NULL
                )
            )
        SQL);

        DB::statement(<<<'SQL'
            ALTER TABLE transit_events ADD CONSTRAINT transit_events_stool_fields_check CHECK (
                type <> 'stool' OR (
                    bristol IS NOT NULL AND bristol BETWEEN 1 AND 7
                    AND stool_urgent IS NOT NULL
                    AND straining_or_pain IS NOT NULL
                    AND blood IS NOT NULL
                    AND urgency_level IS NULL
                    AND leak IS NULL
                    AND asleep IS NULL
                )
            )
        SQL);
    }

    public function down(): void
    {
        Schema::dropIfExists('transit_events');
    }
};
