<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Attendance;
use App\Models\Student;
use App\Models\SchoolClass;
use Carbon\Carbon;

class StudentAttendanceSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Get students with classes
        $students = Student::whereNotNull('class_id')->with('schoolClass')->get();
        
        if ($students->isEmpty()) {
            $this->command->info('No students with classes found. Please assign students to classes first.');
            return;
        }

        // Generate attendance records for the last 30 days
        $startDate = Carbon::now()->subDays(30);
        $endDate = Carbon::now();

        foreach ($students as $student) {
            $currentDate = $startDate->copy();
            
            while ($currentDate <= $endDate) {
                // Skip weekends
                if ($currentDate->isWeekend()) {
                    $currentDate->addDay();
                    continue;
                }

                // 85% chance of being present, 10% late, 5% absent
                $rand = rand(1, 100);
                if ($rand <= 85) {
                    $status = 'present';
                } elseif ($rand <= 95) {
                    $status = 'late';
                } else {
                    $status = 'absent';
                }

                // Create attendance record
                Attendance::create([
                    'student_id' => $student->id,
                    'class_id' => $student->class_id,
                    'date' => $currentDate->format('Y-m-d'),
                    'status' => $status,
                    'notes' => $status === 'late' ? 'Arrived 10 minutes late' : null,
                ]);

                $currentDate->addDay();
            }

            $this->command->info("Created attendance records for student: {$student->name}");
        }

        $this->command->info('Student attendance records created successfully!');
    }
}
