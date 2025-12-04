<?php

namespace Database\Seeders;

use App\Models\SchoolClass;
use App\Models\Student;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class StudentSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $classes = SchoolClass::all();

        if ($classes->count() > 0) {
            // Students for Mathematics 101
            $mathClass = $classes->where('class_name', 'Mathematics 101')->first();
            if ($mathClass) {
                $students = [
                    ['name' => 'Alice Johnson', 'student_number' => 'STU001', 'email' => 'alice.johnson@student.com'],
                    ['name' => 'Bob Smith', 'student_number' => 'STU002', 'email' => 'bob.smith@student.com'],
                    ['name' => 'Charlie Brown', 'student_number' => 'STU003', 'email' => 'charlie.brown@student.com'],
                    ['name' => 'Diana Prince', 'student_number' => 'STU004', 'email' => 'diana.prince@student.com'],
                    ['name' => 'Ethan Hunt', 'student_number' => 'STU005', 'email' => 'ethan.hunt@student.com'],
                ];

                foreach ($students as $studentData) {
                    Student::firstOrCreate(
                        ['student_number' => $studentData['student_number']],
                        array_merge($studentData, [
                            'class_id' => $mathClass->id,
                            'date_of_birth' => fake()->dateTimeBetween('-20 years', '-16 years')->format('Y-m-d'),
                        ])
                    );
                }
            }

            // Students for English Literature
            $englishClass = $classes->where('class_name', 'English Literature')->first();
            if ($englishClass) {
                $students = [
                    ['name' => 'Fiona Gallagher', 'student_number' => 'STU006', 'email' => 'fiona.gallagher@student.com'],
                    ['name' => 'George Wilson', 'student_number' => 'STU007', 'email' => 'george.wilson@student.com'],
                    ['name' => 'Hannah Montana', 'student_number' => 'STU008', 'email' => 'hannah.montana@student.com'],
                    ['name' => 'Ian Malcolm', 'student_number' => 'STU009', 'email' => 'ian.malcolm@student.com'],
                    ['name' => 'Julia Roberts', 'student_number' => 'STU010', 'email' => 'julia.roberts@student.com'],
                ];

                foreach ($students as $studentData) {
                    Student::firstOrCreate(
                        ['student_number' => $studentData['student_number']],
                        array_merge($studentData, [
                            'class_id' => $englishClass->id,
                            'date_of_birth' => fake()->dateTimeBetween('-20 years', '-16 years')->format('Y-m-d'),
                        ])
                    );
                }
            }

            // Students for Biology 101
            $biologyClass = $classes->where('class_name', 'Biology 101')->first();
            if ($biologyClass) {
                $students = [
                    ['name' => 'Kevin Hart', 'student_number' => 'STU011', 'email' => 'kevin.hart@student.com'],
                    ['name' => 'Luna Lovegood', 'student_number' => 'STU012', 'email' => 'luna.lovegood@student.com'],
                    ['name' => 'Michael Jordan', 'student_number' => 'STU013', 'email' => 'michael.jordan@student.com'],
                    ['name' => 'Natalie Portman', 'student_number' => 'STU014', 'email' => 'natalie.portman@student.com'],
                    ['name' => 'Oliver Queen', 'student_number' => 'STU015', 'email' => 'oliver.queen@student.com'],
                ];

                foreach ($students as $studentData) {
                    Student::firstOrCreate(
                        ['student_number' => $studentData['student_number']],
                        array_merge($studentData, [
                            'class_id' => $biologyClass->id,
                            'date_of_birth' => fake()->dateTimeBetween('-20 years', '-16 years')->format('Y-m-d'),
                        ])
                    );
                }
            }

            // Add some students to other classes as well
            $algebrasClass = $classes->where('class_name', 'Algebra II')->first();
            if ($algebrasClass) {
                $students = [
                    ['name' => 'Peter Parker', 'student_number' => 'STU016', 'email' => 'peter.parker@student.com'],
                    ['name' => 'Quinn Fabray', 'student_number' => 'STU017', 'email' => 'quinn.fabray@student.com'],
                    ['name' => 'Rachel Green', 'student_number' => 'STU018', 'email' => 'rachel.green@student.com'],
                ];

                foreach ($students as $studentData) {
                    Student::firstOrCreate(
                        ['student_number' => $studentData['student_number']],
                        array_merge($studentData, [
                            'class_id' => $algebrasClass->id,
                            'date_of_birth' => fake()->dateTimeBetween('-20 years', '-16 years')->format('Y-m-d'),
                        ])
                    );
                }
            }
        }
    }
}
