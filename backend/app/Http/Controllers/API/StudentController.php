<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Student;
use App\Models\SchoolClass;
use Illuminate\Http\Request;

class StudentController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $classId = $request->query('class_id');
        $unassigned = $request->query('unassigned'); // Add parameter for unassigned students
        
        $query = Student::with(['schoolClass.teacher', 'attendances', 'subjects', 'user']);
        
        // Filter by class if provided
        if ($classId) {
            $schoolClass = SchoolClass::findOrFail($classId);
            
            // Check if user has permission to view this class's students
            if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized',
                ], 403);
            }
            
            // Filter by students enrolled in this class (either primary or secondary enrollment)
            $query->where(function($q) use ($classId) {
                $q->where('class_id', $classId)
                  ->orWhereHas('enrolledClasses', function($subQ) use ($classId) {
                      $subQ->where('school_classes.id', $classId);
                  });
            });
        } elseif ($unassigned === 'true') {
            // Get unassigned students (class_id is null)
            $query->whereNull('class_id');
        } else {
            // If no class specified, filter by user's classes for teachers
            if ($user->role === 'teacher') {
                $userClassIds = $user->classes()->pluck('id');
                $query->whereIn('class_id', $userClassIds);
            }
        }
        
        $students = $query->get()->map(function ($student) {
            // Calculate attendance statistics
            $attendanceRecords = $student->attendances;
            $totalClasses = $attendanceRecords->count();
            $presentCount = $attendanceRecords->where('status', 'present')->count();
            $lateCount = $attendanceRecords->where('status', 'late')->count();
            $absentCount = $attendanceRecords->where('status', 'absent')->count();
            $attendanceRate = $totalClasses > 0 ? 
                round(($presentCount + $lateCount) / $totalClasses * 100, 2) : 0;

            return [
                'id' => $student->id,
                'name' => $student->name,
                'student_number' => $student->student_number,
                'email' => $student->email,
                'date_of_birth' => $student->date_of_birth,
                'class_id' => $student->class_id,
                'created_at' => $student->created_at,
                'updated_at' => $student->updated_at,
                
                // School class information
                'school_class' => $student->schoolClass ? [
                    'id' => $student->schoolClass->id,
                    'class_name' => $student->schoolClass->class_name,
                    'subject' => $student->schoolClass->subject,
                    'description' => $student->schoolClass->description,
                    'teacher' => $student->schoolClass->teacher ? [
                        'id' => $student->schoolClass->teacher->id,
                        'name' => $student->schoolClass->teacher->name,
                        'email' => $student->schoolClass->teacher->email,
                    ] : null,
                ] : null,
                
                // User information (if linked)
                'user' => $student->user ? [
                    'id' => $student->user->id,
                    'id_number' => $student->user->id_number,
                    'department' => $student->user->department,
                    'section' => $student->user->section,
                    'contact_number' => $student->user->contact_number,
                    'year_level' => $student->user->year_level,
                    'profile_picture' => $student->user->profile_picture,
                ] : null,
                
                // Subject enrollments
                'subjects_enrolled' => $student->subjects->count(),
                'subjects' => $student->subjects->map(function ($subject) {
                    return [
                        'id' => $subject->id,
                        'subject_name' => $subject->subject_name,
                        'subject_code' => $subject->subject_code,
                        'enrolled_at' => $subject->pivot->enrolled_at,
                    ];
                }),
                
                // Attendance statistics
                'attendance_stats' => [
                    'total_classes' => $totalClasses,
                    'present_count' => $presentCount,
                    'late_count' => $lateCount,
                    'absent_count' => $absentCount,
                    'attendance_rate' => $attendanceRate,
                ],
                
                // Recent attendance (last 5 records)
                'recent_attendance' => $attendanceRecords->sortByDesc('date')->take(5)->map(function ($record) {
                    return [
                        'id' => $record->id,
                        'date' => $record->date->format('Y-m-d'),
                        'status' => $record->status,
                        'time_in' => $record->time_in ? $record->time_in->format('H:i') : null,
                        'time_out' => $record->time_out ? $record->time_out->format('H:i') : null,
                        'notes' => $record->notes,
                        'class_name' => $record->schoolClass ? $record->schoolClass->class_name : 'Unknown',
                    ];
                })->values(),
            ];
        });
        
        return response()->json([
            'status' => 'success',
            'data' => $students,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'student_number' => 'required|string|unique:students,student_number',
            'email' => 'nullable|email|unique:students,email',
            'date_of_birth' => 'nullable|date',
            'class_id' => 'required|exists:school_classes,id',
        ]);

        $user = $request->user();
        $schoolClass = SchoolClass::findOrFail($request->class_id);
        
        // Check if user has permission to add students to this class
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $student = Student::create($request->all());
        $student->load(['schoolClass', 'attendances']);

        return response()->json([
            'status' => 'success',
            'data' => $student,
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, string $id)
    {
        $user = $request->user();
        $student = Student::with(['schoolClass', 'attendances'])->findOrFail($id);
        
        // Check if user has permission to view this student
        if ($user->role === 'teacher' && $student->schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        return response()->json([
            'status' => 'success',
            'data' => $student,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $user = $request->user();
        $student = Student::with('schoolClass')->findOrFail($id);
        
        // Check if user has permission to update this student
        if ($user->role === 'teacher' && $student->schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'student_number' => 'sometimes|required|string|unique:students,student_number,' . $id,
            'email' => 'nullable|email|unique:students,email,' . $id,
            'date_of_birth' => 'nullable|date',
            'class_id' => 'sometimes|required|exists:school_classes,id',
        ]);

        $student->update($request->all());
        $student->load(['schoolClass', 'attendances']);

        return response()->json([
            'status' => 'success',
            'data' => $student,
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, string $id)
    {
        $user = $request->user();
        $student = Student::with('schoolClass')->findOrFail($id);
        
        // Check if user has permission to delete this student
        if ($user->role === 'teacher' && $student->schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $student->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Student deleted successfully',
        ]);
    }

    /**
     * Get attendance records for a specific student.
     */
    public function getAttendance(Request $request, string $studentId)
    {
        $user = $request->user();
        
        // If user is a student, get their student record
        if ($user->role === 'student') {
            $student = $user->student;
            if (!$student) {
                // Try to find student by email as fallback
                $student = Student::where('email', $user->email)->first();
                if (!$student) {
                    // Create a student record if it doesn't exist
                    $student = Student::create([
                        'user_id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                        'student_number' => $user->student_number ?: $user->id_number ?: 'STU' . str_pad($user->id, 4, '0', STR_PAD_LEFT),
                        'class_id' => null,
                    ]);
                }
            }
            // Use the actual student ID for queries
            $studentId = $student->id;
        } else {
            $student = Student::findOrFail($studentId);
        }
        
        if ($user->role === 'teacher') {
            // Check if teacher teaches this student
            $teacherClasses = $user->classes()->pluck('id');
            if (!$teacherClasses->contains($student->class_id)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized',
                ], 403);
            }
        }

        // Get attendance records
        $attendanceRecords = \App\Models\Attendance::where('student_id', $studentId)
            ->with(['schoolClass'])
            ->orderBy('date', 'desc')
            ->get();

        // Calculate statistics
        $totalClasses = $attendanceRecords->count();
        $presentCount = $attendanceRecords->where('status', 'present')->count();
        $lateCount = $attendanceRecords->where('status', 'late')->count();
        $absentCount = $attendanceRecords->where('status', 'absent')->count();
        
        $attendanceRate = $totalClasses > 0 ? 
            round(($presentCount + $lateCount) / $totalClasses * 100, 2) : 0;

        // Get this week's attendance
        $startOfWeek = \Carbon\Carbon::now()->startOfWeek();
        $endOfWeek = \Carbon\Carbon::now()->endOfWeek();
        $weekAttendance = $attendanceRecords->whereBetween('date', [$startOfWeek, $endOfWeek]);
        $weekTotal = $weekAttendance->count();
        $weekPresent = $weekAttendance->whereIn('status', ['present', 'late'])->count();
        $thisWeekAttendance = $weekTotal > 0 ? round($weekPresent / $weekTotal * 100, 2) : 0;

        // Get this month's attendance
        $startOfMonth = \Carbon\Carbon::now()->startOfMonth();
        $endOfMonth = \Carbon\Carbon::now()->endOfMonth();
        $monthAttendance = $attendanceRecords->whereBetween('date', [$startOfMonth, $endOfMonth]);
        $monthTotal = $monthAttendance->count();
        $monthPresent = $monthAttendance->whereIn('status', ['present', 'late'])->count();
        $monthlyAttendance = $monthTotal > 0 ? round($monthPresent / $monthTotal * 100, 2) : 0;

        // Group by subject
        $bySubject = $attendanceRecords->groupBy('schoolClass.subject')->map(function ($records, $subject) {
            $total = $records->count();
            $attended = $records->whereIn('status', ['present', 'late'])->count();
            $percentage = $total > 0 ? round($attended / $total * 100, 1) : 0;
            
            return [
                'subject' => $subject ?: 'General',
                'totalClasses' => $total,
                'attended' => $attended,
                'percentage' => $percentage,
            ];
        })->values();

        $stats = [
            'totalClasses' => $totalClasses,
            'attendedClasses' => $presentCount + $lateCount,
            'attendanceRate' => $attendanceRate,
            'thisWeekAttendance' => $thisWeekAttendance,
            'monthlyAttendance' => $monthlyAttendance,
            'presentDays' => $presentCount,
            'lateDays' => $lateCount,
            'absentDays' => $absentCount,
        ];

        $recent = $attendanceRecords->take(10)->map(function ($record) {
            return [
                'id' => $record->id,
                'subject_name' => $record->schoolClass->subject ?: $record->schoolClass->class_name,
                'subject_code' => $record->subject ? $record->subject->subject_code : 'N/A',
                'date' => $record->date->format('Y-m-d'),
                'day_of_week' => $record->day_of_week,
                'status' => $record->status,
                'time_in' => $record->time_in ? $record->time_in->format('H:i') : null,
                'time_out' => $record->time_out ? $record->time_out->format('H:i') : null,
                'notes' => $record->notes,
                'teacher_name' => $record->schoolClass->teacher->name ?? 'Unknown',
                'class_name' => $record->schoolClass->class_name,
            ];
        });

        // Create attendance table data (for table view)
        $attendanceTable = $attendanceRecords->map(function ($record) {
            return [
                'id' => $record->id,
                'time' => $record->time_in ? \Carbon\Carbon::parse($record->time_in)->format('H:i') : 'N/A',
                'day' => $record->day_of_week,
                'fullname' => $record->student->name,
                'id_number' => $record->student->student_number ?: $record->student->user->id_number ?? 'N/A',
                'year_section' => ($record->student->user->year_level ?? 'N/A') . ' ' . ($record->student->user->section ?? ''),
                'department' => $record->student->user->department ?? 'N/A',
                'time_in' => $record->time_in ? $record->time_in->format('H:i') : null,
                'time_out' => $record->time_out ? $record->time_out->format('H:i') : null,
                'status' => $record->status,
                'date' => $record->date->format('Y-m-d'),
                'subject_name' => $record->schoolClass->subject ?: $record->schoolClass->class_name,
                'subject_code' => $record->subject ? $record->subject->subject_code : 'N/A',
                'teacher_name' => $record->schoolClass->teacher->name ?? 'Unknown',
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => [
                'stats' => $stats,
                'recent' => $recent,
                'table' => $attendanceTable,
                'bySubject' => $bySubject,
            ],
        ]);
    }

    /**
     * Get classes for a specific student.
     */
    public function getClasses(Request $request, string $studentId)
    {
        $user = $request->user();
        
        // If user is a student, automatically find their student record
        if ($user->role === 'student') {
            // First try to get student via relationship
            $student = $user->student;
            
            // If not found via relationship, try by email
            if (!$student) {
                $student = Student::with(['enrolledClasses.teacher'])->where('email', $user->email)->first();
            }
            
            // If still not found, try by user_id
            if (!$student) {
                $student = Student::with(['enrolledClasses.teacher'])->where('user_id', $user->id)->first();
            }
            
            // If still not found, try by the passed studentId (might be user ID)
                if (!$student) {
                $student = Student::with(['enrolledClasses.teacher'])->find($studentId);
            }
            
            // If still not found, try by email one more time with studentId as fallback
            if (!$student) {
                $student = Student::with(['enrolledClasses.teacher'])->where('email', $user->email)->first();
                }
            
            // If still not found, create one
            if (!$student) {
                $student = Student::create([
                    'user_id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'student_number' => $user->student_number ?: $user->id_number ?: 'STU' . str_pad($user->id, 4, '0', STR_PAD_LEFT),
                    'class_id' => null,
                ]);
                $student->load(['enrolledClasses.teacher']);
            }
        } else {
            // For non-students (teachers/admins), find by studentId
            $student = Student::with(['enrolledClasses.teacher'])->findOrFail($studentId);
        }
        
        if ($user->role === 'teacher') {
            // Check if teacher teaches this student
            $teacherClasses = $user->classes()->pluck('id');
            if (!$teacherClasses->contains($student->class_id)) {
                // Also check if student is enrolled in any of teacher's classes
                $isEnrolled = $student->enrolledClasses->whereIn('id', $teacherClasses)->isNotEmpty();
                
                if (!$isEnrolled) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized',
                ], 403);
                }
            }
        }

        // Generate classes based on student's enrollments
        $upcomingClasses = [];
        
        // Combine primary class (if any) and enrolled classes
        $classes = $student->enrolledClasses;
        
        if ($classes->isEmpty() && $student->schoolClass) {
            $classes = collect([$student->schoolClass]);
        }
        
        foreach ($classes as $class) {
            $schedule = $class->schedule ?: [];
            $teacherName = $class->teacher ? $class->teacher->name : 'Unknown Teacher';
            $department = $class->teacher ? $class->teacher->department : '';
            
            if (empty($schedule)) {
                $upcomingClasses[] = [
                    'id' => $class->id,
                    'subject_name' => $class->class_name,
                    'subject_code' => $class->subject ?: 'N/A',
                    'time' => 'TBA',
                    'teacher' => [
                        'name' => $teacherName,
                        'department' => $department,
                    ],
                    'room' => $class->room_number ?: 'TBA',
                    'description' => $class->description,
                    'schedule' => [],
                ];
                continue;
            }
            
            // Format schedule
            $formattedSchedule = [];
            foreach ($schedule as $sched) {
                $formattedSchedule[] = [
                    'day' => $sched['day'],
                    'time_start' => $sched['time_start'],
                    'time_end' => $sched['time_end'],
                ];
                
                // Add to upcoming classes (flat list for display if needed, or grouped)
            }
            
            $upcomingClasses[] = [
                'id' => $class->id,
                'subject_name' => $class->class_name,
                'subject_code' => $class->subject ?: 'N/A',
                'time' => isset($schedule[0]) ? $schedule[0]['time_start'] : 'TBA',
                'teacher' => [
                    'name' => $teacherName,
                    'department' => $department,
                ],
                'room' => $class->room_number ?: 'TBA',
                'description' => $class->description,
                'schedule' => $formattedSchedule,
            ];
        }
        
        if (empty($upcomingClasses)) {
            // If no class assigned, show a message
            $upcomingClasses = [];
        }

        return response()->json([
            'status' => 'success',
            'data' => $upcomingClasses,
        ]);
    }
}

