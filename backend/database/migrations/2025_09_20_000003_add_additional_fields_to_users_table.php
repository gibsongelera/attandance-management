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
        Schema::table('users', function (Blueprint $table) {
            $table->string('id_number')->nullable()->unique()->after('email');
            $table->string('department')->nullable()->after('student_number');
            $table->string('section')->nullable()->after('department');
            $table->string('contact_number')->nullable()->after('section');
            $table->enum('year_level', ['1st', '2nd', '3rd', '4th', '5th'])->nullable()->after('contact_number');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['id_number', 'department', 'section', 'contact_number', 'year_level']);
        });
    }
};
