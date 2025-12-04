<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Create admin user
        User::firstOrCreate(
            ['email' => 'admin@attendance.com'],
            [
                'name' => 'Admin User',
                'email' => 'admin@attendance.com',
                'password' => Hash::make('password'),
                'role' => 'admin',
            ]
        );

        // Create teacher users
        User::firstOrCreate(
            ['email' => 'teacher1@attendance.com'],
            [
                'name' => 'John Smith',
                'email' => 'teacher1@attendance.com',
                'password' => Hash::make('password'),
                'role' => 'teacher',
            ]
        );

        User::firstOrCreate(
            ['email' => 'teacher2@attendance.com'],
            [
                'name' => 'Jane Doe',
                'email' => 'teacher2@attendance.com',
                'password' => Hash::make('password'),
                'role' => 'teacher',
            ]
        );

        User::firstOrCreate(
            ['email' => 'teacher3@attendance.com'],
            [
                'name' => 'Mike Johnson',
                'email' => 'teacher3@attendance.com',
                'password' => Hash::make('password'),
                'role' => 'teacher',
            ]
        );
    }
}
