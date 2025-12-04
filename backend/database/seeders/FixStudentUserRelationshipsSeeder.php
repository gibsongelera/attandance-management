<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Student;

class FixStudentUserRelationshipsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Find all users with student role that don't have student records
        $studentUsers = User::where('role', 'student')->get();
        
        foreach ($studentUsers as $user) {
            // Check if student record exists
            $existingStudent = Student::where('email', $user->email)->first();
            
            if ($existingStudent) {
                // Update existing student record with user_id
                $existingStudent->update(['user_id' => $user->id]);
                $this->command->info("Updated student record for {$user->name} with user_id: {$user->id}");
            } else {
                // Create new student record
                $studentData = [
                    'user_id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'student_number' => $user->student_number ?: $user->id_number ?: 'STU' . str_pad($user->id, 4, '0', STR_PAD_LEFT),
                    'class_id' => null, // Will be assigned later by admin
                ];
                
                Student::create($studentData);
                $this->command->info("Created student record for {$user->name}");
            }
        }
        
        // Also create attendance data for testing if needed
        $this->createSampleAttendanceData();
    }
    
    private function createSampleAttendanceData()
    {
        $students = Student::whereNotNull('user_id')->get();
        
        if ($students->count() === 0) {
            $this->command->info("No students found to create attendance data");
            return;
        }
        
        // Create some sample attendance records for testing
        foreach ($students->take(3) as $student) {
            $dates = [
                now()->subDays(5)->format('Y-m-d'),
                now()->subDays(3)->format('Y-m-d'),
                now()->subDays(1)->format('Y-m-d'),
            ];
            
            foreach ($dates as $date) {
                \App\Models\Attendance::create([
                    'student_id' => $student->id,
                    'class_id' => $student->class_id ?? 1, // Use first available class if no class assigned
                    'date' => $date,
                    'status' => ['present', 'late', 'present'][array_rand(['present', 'late', 'present'])],
                    'time_in' => '08:' . rand(0, 59),
                    'time_out' => '10:' . rand(0, 59),
                    'day_of_week' => \Carbon\Carbon::parse($date)->format('l'),
                ]);
            }
            
            $this->command->info("Created sample attendance records for {$student->name}");
        }
    }
}
