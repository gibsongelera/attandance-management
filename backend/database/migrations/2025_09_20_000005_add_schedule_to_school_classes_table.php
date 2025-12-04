<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('school_classes', function (Blueprint $table) {
            $table->json('schedule')->nullable()->after('description');
            $table->string('room_number')->nullable()->after('schedule');
            $table->integer('duration_minutes')->default(60)->after('room_number');
            $table->boolean('is_active')->default(true)->after('duration_minutes');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('school_classes', function (Blueprint $table) {
            $table->dropColumn(['schedule', 'room_number', 'duration_minutes', 'is_active']);
        });
    }
};
