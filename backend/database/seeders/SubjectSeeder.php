<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Subject;
use App\Models\User;

class SubjectSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Get available teachers
        $teachers = User::where('role', 'teacher')->get();
        
        // Create sample subjects
        $subjects = [
            [
                'subject_name' => 'Mathematics',
                'subject_code' => 'MATH101',
                'description' => 'Introduction to Mathematics',
                'teacher_id' => $teachers->isNotEmpty() ? $teachers->first()->id : null,
                'schedule' => [
                    [
                        'day' => 'Monday',
                        'time_start' => '08:00',
                        'time_end' => '10:00'
                    ],
                    [
                        'day' => 'Wednesday',
                        'time_start' => '08:00',
                        'time_end' => '10:00'
                    ]
                ],
                'is_active' => true,
            ],
            [
                'subject_name' => 'Science',
                'subject_code' => 'SCI101',
                'description' => 'General Science',
                'teacher_id' => $teachers->count() > 1 ? $teachers->skip(1)->first()->id : ($teachers->isNotEmpty() ? $teachers->first()->id : null),
                'schedule' => [
                    [
                        'day' => 'Tuesday',
                        'time_start' => '10:00',
                        'time_end' => '12:00'
                    ],
                    [
                        'day' => 'Thursday',
                        'time_start' => '10:00',
                        'time_end' => '12:00'
                    ]
                ],
                'is_active' => true,
            ],
            [
                'subject_name' => 'English',
                'subject_code' => 'ENG101',
                'description' => 'English Language and Literature',
                'teacher_id' => $teachers->isNotEmpty() ? $teachers->first()->id : null,
                'schedule' => [
                    [
                        'day' => 'Monday',
                        'time_start' => '14:00',
                        'time_end' => '16:00'
                    ],
                    [
                        'day' => 'Friday',
                        'time_start' => '08:00',
                        'time_end' => '10:00'
                    ]
                ],
                'is_active' => true,
            ],
            [
                'subject_name' => 'Computer Programming',
                'subject_code' => 'CS101',
                'description' => 'Introduction to Programming',
                'teacher_id' => $teachers->count() > 1 ? $teachers->skip(1)->first()->id : ($teachers->isNotEmpty() ? $teachers->first()->id : null),
                'schedule' => [
                    [
                        'day' => 'Tuesday',
                        'time_start' => '14:00',
                        'time_end' => '17:00'
                    ],
                    [
                        'day' => 'Thursday',
                        'time_start' => '14:00',
                        'time_end' => '17:00'
                    ]
                ],
                'is_active' => true,
            ],
            [
                'subject_name' => 'History',
                'subject_code' => 'HIST101',
                'description' => 'World History',
                'teacher_id' => $teachers->isNotEmpty() ? $teachers->first()->id : null,
                'schedule' => [
                    [
                        'day' => 'Wednesday',
                        'time_start' => '10:00',
                        'time_end' => '12:00'
                    ]
                ],
                'is_active' => true,
            ],
        ];

        foreach ($subjects as $subjectData) {
            Subject::updateOrCreate(
                ['subject_code' => $subjectData['subject_code']],
                $subjectData
            );
            
            $this->command->info("Created/Updated subject: {$subjectData['subject_name']} ({$subjectData['subject_code']})");
        }

        $this->command->info('Subjects seeded successfully!');
    }
}
