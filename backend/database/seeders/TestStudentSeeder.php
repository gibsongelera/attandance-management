<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Student;
use App\Models\User;
use App\Models\SchoolClass;
use Illuminate\Support\Facades\Hash;

class TestStudentSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Get available classes
        $classes = SchoolClass::all();
        
        if ($classes->isEmpty()) {
            $this->command->info('No classes found. Please create classes first.');
            return;
        }

        // Create test students
        $testStudents = [
            [
                'name' => 'John Doe',
                'email' => 'john.doe@student.com',
                'student_number' => 'STU001',
                'class_id' => $classes->first()->id,
            ],
            [
                'name' => 'Jane Smith',
                'email' => 'jane.smith@student.com',
                'student_number' => 'STU002',
                'class_id' => $classes->first()->id,
            ],
            [
                'name' => 'Mike Johnson',
                'email' => 'mike.johnson@student.com',
                'student_number' => 'STU003',
                'class_id' => $classes->count() > 1 ? $classes->skip(1)->first()->id : $classes->first()->id,
            ],
            [
                'name' => 'Sarah Wilson',
                'email' => 'sarah.wilson@student.com',
                'student_number' => 'STU004',
                'class_id' => null, // Unassigned student
            ],
            [
                'name' => 'David Brown',
                'email' => 'david.brown@student.com',
                'student_number' => 'STU005',
                'class_id' => null, // Unassigned student
            ],
        ];

        foreach ($testStudents as $studentData) {
            // Create user account for student
            $user = User::create([
                'name' => $studentData['name'],
                'email' => $studentData['email'],
                'password' => Hash::make('student123'),
                'role' => 'student',
                'student_number' => $studentData['student_number'],
            ]);

            // Create student record
            Student::create([
                'name' => $studentData['name'],
                'student_number' => $studentData['student_number'],
                'email' => $studentData['email'],
                'class_id' => $studentData['class_id'],
            ]);

            $this->command->info("Created student: {$studentData['name']} ({$studentData['student_number']})");
        }

        $this->command->info('Test students created successfully!');
    }
}
