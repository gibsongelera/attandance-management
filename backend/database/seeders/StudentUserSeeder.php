<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Student;
use App\Models\SchoolClass;
use Illuminate\Support\Facades\Hash;

class StudentUserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Get available classes
        $classes = SchoolClass::all();
        $classIds = $classes->pluck('id')->toArray();
        
        // Create student users with passwords and corresponding Student records
        $studentUsers = [
            [
                'name' => 'John Doe',
                'email' => 'john.doe@student.com',
                'password' => 'password123',
                'student_number' => 'STU101',
                'class_id' => $classIds[0] ?? null,
            ],
            [
                'name' => 'Jane Smith',
                'email' => 'jane.smith@student.com',
                'password' => 'password123',
                'student_number' => 'STU102',
                'class_id' => $classIds[1] ?? null,
            ],
            [
                'name' => 'Mike Johnson',
                'email' => 'mike.johnson@student.com',
                'password' => 'password123',
                'student_number' => 'STU103',
                'class_id' => $classIds[0] ?? null,
            ],
            [
                'name' => 'Sarah Wilson',
                'email' => 'sarah.wilson@student.com',
                'password' => 'password123',
                'student_number' => 'STU104',
                'class_id' => null, // Unassigned
            ],
            [
                'name' => 'Alex Johnson',
                'email' => 'alex.johnson@student.com',
                'password' => 'password123',
                'student_number' => 'STU105',
                'class_id' => null, // Unassigned
            ],
            [
                'name' => 'Emma Wilson',
                'email' => 'emma.wilson@student.com',
                'password' => 'password123',
                'student_number' => 'STU110',
                'class_id' => null, // Unassigned
            ],
        ];

        foreach ($studentUsers as $studentData) {
            // Create or update user
            $user = User::updateOrCreate(
                ['email' => $studentData['email']],
                [
                    'name' => $studentData['name'],
                    'email' => $studentData['email'],
                    'password' => Hash::make($studentData['password']),
                    'role' => 'student',
                    'student_number' => $studentData['student_number'],
                ]
            );

            // Create or update corresponding student record
            Student::updateOrCreate(
                ['email' => $studentData['email']],
                [
                    'name' => $studentData['name'],
                    'email' => $studentData['email'],
                    'student_number' => $studentData['student_number'],
                    'class_id' => $studentData['class_id'],
                ]
            );

            $this->command->info("Created/Updated student user: {$user->name} ({$user->email})");
        }

        $this->command->info('Student users and records created successfully!');
        $this->command->info('Password for all student accounts: password123');
    }
}
