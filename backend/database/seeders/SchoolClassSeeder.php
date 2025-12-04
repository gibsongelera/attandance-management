<?php

namespace Database\Seeders;

use App\Models\SchoolClass;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class SchoolClassSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $teachers = User::where('role', 'teacher')->get();

        if ($teachers->count() > 0) {
            $teacher1 = $teachers->where('email', 'teacher1@attendance.com')->first();
            $teacher2 = $teachers->where('email', 'teacher2@attendance.com')->first();
            $teacher3 = $teachers->where('email', 'teacher3@attendance.com')->first();

            // Classes for Teacher 1
            if ($teacher1) {
                SchoolClass::firstOrCreate(
                    ['class_name' => 'Mathematics 101', 'teacher_id' => $teacher1->id],
                    [
                        'class_name' => 'Mathematics 101',
                        'subject' => 'Mathematics',
                        'description' => 'Basic mathematics for beginners',
                        'teacher_id' => $teacher1->id,
                    ]
                );

                SchoolClass::firstOrCreate(
                    ['class_name' => 'Algebra II', 'teacher_id' => $teacher1->id],
                    [
                        'class_name' => 'Algebra II',
                        'subject' => 'Mathematics',
                        'description' => 'Advanced algebra concepts',
                        'teacher_id' => $teacher1->id,
                    ]
                );
            }

            // Classes for Teacher 2
            if ($teacher2) {
                SchoolClass::firstOrCreate(
                    ['class_name' => 'English Literature', 'teacher_id' => $teacher2->id],
                    [
                        'class_name' => 'English Literature',
                        'subject' => 'English',
                        'description' => 'Study of classic and modern literature',
                        'teacher_id' => $teacher2->id,
                    ]
                );

                SchoolClass::firstOrCreate(
                    ['class_name' => 'Creative Writing', 'teacher_id' => $teacher2->id],
                    [
                        'class_name' => 'Creative Writing',
                        'subject' => 'English',
                        'description' => 'Develop creative writing skills',
                        'teacher_id' => $teacher2->id,
                    ]
                );
            }

            // Classes for Teacher 3
            if ($teacher3) {
                SchoolClass::firstOrCreate(
                    ['class_name' => 'Biology 101', 'teacher_id' => $teacher3->id],
                    [
                        'class_name' => 'Biology 101',
                        'subject' => 'Science',
                        'description' => 'Introduction to biological sciences',
                        'teacher_id' => $teacher3->id,
                    ]
                );

                SchoolClass::firstOrCreate(
                    ['class_name' => 'Chemistry Basics', 'teacher_id' => $teacher3->id],
                    [
                        'class_name' => 'Chemistry Basics',
                        'subject' => 'Science',
                        'description' => 'Fundamental chemistry concepts',
                        'teacher_id' => $teacher3->id,
                    ]
                );
            }
        }
    }
}
