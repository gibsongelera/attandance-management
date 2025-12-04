<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\SchoolClass;
use Illuminate\Http\Request;

class SchoolClassController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        
        // Admin can see all classes, teacher only their own
        $query = SchoolClass::with(['teacher', 'enrolledStudents.user']);
        
        if ($user->role === 'teacher') {
            $query->where('teacher_id', $user->id);
        }
        
        $classes = $query->get()->map(function ($class) {
            return [
                'id' => $class->id,
                'class_name' => $class->class_name,
                'subject' => $class->subject,
                'description' => $class->description,
                'teacher_id' => $class->teacher_id,
                'room_number' => $class->room_number,
                'schedule' => $class->schedule,
                'is_active' => $class->is_active,
                'created_at' => $class->created_at,
                'updated_at' => $class->updated_at,
                'teacher' => $class->teacher,
                'students_count' => $class->enrolledStudents->count(),
                'students' => $class->enrolledStudents,
            ];
        });
        
        return response()->json([
            'status' => 'success',
            'data' => $classes,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'class_name' => 'required|string|max:255',
            'subject' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'teacher_id' => 'required|exists:users,id',
            'schedule' => 'nullable|array',
            'schedule.*.day' => 'required|string|in:Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday',
            'schedule.*.time_start' => 'required|date_format:H:i',
            'schedule.*.time_end' => 'required|date_format:H:i|after:schedule.*.time_start',
            'room_number' => 'nullable|string|max:50',
            'duration_minutes' => 'nullable|integer|min:30|max:300',
            'is_active' => 'nullable|boolean',
        ]);

        // Validate schedule conflicts
        if ($request->schedule) {
            $this->validateScheduleConflicts($request->schedule, $request->teacher_id);
        }

        $schoolClass = SchoolClass::create($request->all());
        $schoolClass->load(['teacher', 'enrolledStudents.user']);

        return response()->json([
            'status' => 'success',
            'data' => $schoolClass,
            'message' => 'Class created successfully with schedule',
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, string $id)
    {
        $user = $request->user();
        $schoolClass = SchoolClass::with(['teacher', 'enrolledStudents.user', 'attendances'])
            ->findOrFail($id);
            
        // Check if user has permission to view this class
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        return response()->json([
            'status' => 'success',
            'data' => $schoolClass,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $user = $request->user();
        $schoolClass = SchoolClass::findOrFail($id);
        
        // Check if user has permission to update this class
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $request->validate([
            'class_name' => 'sometimes|required|string|max:255',
            'subject' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'teacher_id' => 'sometimes|required|exists:users,id',
            'schedule' => 'nullable|array',
            'schedule.*.day' => 'required|string|in:Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday',
            'schedule.*.time_start' => 'required|date_format:H:i',
            'schedule.*.time_end' => 'required|date_format:H:i|after:schedule.*.time_start',
            'room_number' => 'nullable|string|max:50',
            'duration_minutes' => 'nullable|integer|min:30|max:300',
            'is_active' => 'nullable|boolean',
        ]);

        // Validate schedule conflicts (excluding current class)
        if ($request->schedule) {
            $this->validateScheduleConflicts($request->schedule, $request->teacher_id ?? $schoolClass->teacher_id, $schoolClass->id);
        }

        $schoolClass->update($request->all());
        $schoolClass->load(['teacher', 'enrolledStudents.user']);

        return response()->json([
            'status' => 'success',
            'data' => $schoolClass,
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, string $id)
    {
        $user = $request->user();
        $schoolClass = SchoolClass::findOrFail($id);
        
        // Check if user has permission to delete this class
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $schoolClass->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Class deleted successfully',
        ]);
    }

    /**
     * Assign a student to a class
     */
    public function assignStudent(Request $request, string $classId)
    {
        $user = $request->user();
        $schoolClass = SchoolClass::findOrFail($classId);
        
        // Check if user has permission to assign students to this class
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $request->validate([
            'student_id' => 'required|exists:students,id',
            'is_primary' => 'sometimes|boolean',
            'notes' => 'sometimes|nullable|string|max:500',
        ]);

        $student = \App\Models\Student::findOrFail($request->student_id);
        
        // Check if student is already enrolled in this class using StudentClassEnrollment table
        $existingEnrollment = \App\Models\StudentClassEnrollment::where('student_id', $request->student_id)
            ->where('class_id', $classId)
            ->where('is_active', true)
            ->first();
            
        if ($existingEnrollment) {
                return response()->json([
                    'status' => 'error',
                'message' => 'Student is already actively enrolled in this class',
                'data' => [
                    'student' => $student,
                    'enrollment' => $existingEnrollment,
                ]
                ], 400);
        }
        
        // Check for inactive enrollment
        $inactiveEnrollment = \App\Models\StudentClassEnrollment::where('student_id', $request->student_id)
            ->where('class_id', $classId)
            ->where('is_active', false)
            ->first();
            
        if ($inactiveEnrollment) {
                // Re-activate existing enrollment
            $inactiveEnrollment->update([
                    'is_active' => true,
                    'enrolled_at' => now(),
                'notes' => $request->notes ?? $inactiveEnrollment->notes,
                ]);
            
            // Update primary class if requested
            if ($request->boolean('is_primary')) {
                $student->update(['class_id' => $classId]);
            }
            
            return response()->json([
                'status' => 'success',
                'message' => 'Student re-enrolled successfully',
                'data' => $student->load(['schoolClass', 'enrolledClasses']),
            ]);
        }
        
            // Create new enrollment
            \App\Models\StudentClassEnrollment::create([
                'student_id' => $request->student_id,
                'class_id' => $classId,
                'enrolled_at' => now(),
                'is_active' => true,
                'notes' => $request->notes,
            ]);
        
        // If this is set as primary class, update the student's primary class
        if ($request->boolean('is_primary')) {
            $student->update(['class_id' => $classId]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Student assigned to class successfully',
            'data' => $student->load(['schoolClass', 'enrolledClasses']),
        ]);
    }

    /**
     * Remove a student from a class
     */
    public function removeStudent(Request $request, string $classId, string $studentId)
    {
        $user = $request->user();
        $schoolClass = SchoolClass::findOrFail($classId);
        
        // Check if user has permission to remove students from this class
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $student = \App\Models\Student::findOrFail($studentId);
        
        // Check if student is actually in this class
        if ($student->class_id != $classId) {
            return response()->json([
                'status' => 'error',
                'message' => 'Student is not in this class',
            ], 400);
        }
        
        // Remove student from class (set class_id to null)
        $student->update(['class_id' => null]);

        return response()->json([
            'status' => 'success',
            'message' => 'Student removed from class successfully',
        ]);
    }

    /**
     * Validate schedule conflicts for a teacher
     */
    private function validateScheduleConflicts($schedules, $teacherId, $excludeClassId = null)
    {
        foreach ($schedules as $schedule) {
            $day = $schedule['day'];
            $timeStart = $schedule['time_start'];
            $timeEnd = $schedule['time_end'];

            // Query for existing classes that might conflict
            $query = SchoolClass::where('teacher_id', $teacherId)
                ->where('is_active', true)
                ->whereNotNull('schedule');

            if ($excludeClassId) {
                $query->where('id', '!=', $excludeClassId);
            }

            $existingClasses = $query->get();

            foreach ($existingClasses as $existingClass) {
                if (!$existingClass->schedule) {
                    continue;
                }

                foreach ($existingClass->schedule as $existingSchedule) {
                    if ($existingSchedule['day'] === $day) {
                        $existingStart = $existingSchedule['time_start'];
                        $existingEnd = $existingSchedule['time_end'];

                        // Check for time overlap
                        if ($this->timesOverlap($timeStart, $timeEnd, $existingStart, $existingEnd)) {
                            throw new \Illuminate\Validation\ValidationException(
                                validator([], [])->errors()->add(
                                    'schedule',
                                    "Schedule conflict detected: {$day} {$timeStart}-{$timeEnd} overlaps with existing class '{$existingClass->class_name}' at {$existingStart}-{$existingEnd}"
                                )
                            );
                        }
                    }
                }
            }
        }
    }

    /**
     * Check if two time ranges overlap
     */
    private function timesOverlap($start1, $end1, $start2, $end2)
    {
        $start1 = strtotime($start1);
        $end1 = strtotime($end1);
        $start2 = strtotime($start2);
        $end2 = strtotime($end2);

        return ($start1 < $end2) && ($end1 > $start2);
    }

    /**
     * Get available time slots for a teacher on a specific day
     */
    public function getAvailableTimeSlots(Request $request)
    {
        $request->validate([
            'teacher_id' => 'required|exists:users,id',
            'day' => 'required|string|in:Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday',
            'exclude_class_id' => 'nullable|exists:school_classes,id',
        ]);

        $teacherId = $request->teacher_id;
        $day = $request->day;
        $excludeClassId = $request->exclude_class_id;

        // Get existing schedules for this teacher on this day
        $query = SchoolClass::where('teacher_id', $teacherId)
            ->where('is_active', true)
            ->whereNotNull('schedule');

        if ($excludeClassId) {
            $query->where('id', '!=', $excludeClassId);
        }

        $existingClasses = $query->get();
        $occupiedSlots = [];

        foreach ($existingClasses as $class) {
            if (!$class->schedule) {
                continue;
            }

            foreach ($class->schedule as $schedule) {
                if ($schedule['day'] === $day) {
                    $occupiedSlots[] = [
                        'time_start' => $schedule['time_start'],
                        'time_end' => $schedule['time_end'],
                        'class_name' => $class->class_name,
                    ];
                }
            }
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'day' => $day,
                'occupied_slots' => $occupiedSlots,
                'suggested_slots' => $this->generateSuggestedTimeSlots($occupiedSlots),
            ],
        ]);
    }

    /**
     * Generate suggested available time slots
     */
    private function generateSuggestedTimeSlots($occupiedSlots)
    {
        // Define standard time slots (8 AM to 6 PM)
        $standardSlots = [
            ['time_start' => '08:00', 'time_end' => '09:00'],
            ['time_start' => '09:00', 'time_end' => '10:00'],
            ['time_start' => '10:00', 'time_end' => '11:00'],
            ['time_start' => '11:00', 'time_end' => '12:00'],
            ['time_start' => '13:00', 'time_end' => '14:00'], // After lunch
            ['time_start' => '14:00', 'time_end' => '15:00'],
            ['time_start' => '15:00', 'time_end' => '16:00'],
            ['time_start' => '16:00', 'time_end' => '17:00'],
            ['time_start' => '17:00', 'time_end' => '18:00'],
        ];

        $availableSlots = [];

        foreach ($standardSlots as $slot) {
            $isAvailable = true;
            
            foreach ($occupiedSlots as $occupied) {
                if ($this->timesOverlap($slot['time_start'], $slot['time_end'], $occupied['time_start'], $occupied['time_end'])) {
                    $isAvailable = false;
                    break;
                }
            }

            if ($isAvailable) {
                $availableSlots[] = $slot;
            }
        }

        return $availableSlots;
    }

    /**
     * Get available students for class assignment with search and filtering
     */
    public function getAvailableStudents(Request $request, string $classId)
    {
        $user = $request->user();
        $schoolClass = SchoolClass::findOrFail($classId);
        
        // Check permission
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $search = $request->get('search', '');
        $sort = $request->get('sort', 'name'); // name, student_number, department
        $order = $request->get('order', 'asc'); // asc, desc
        $filter_department = $request->get('filter_department', '');
        $filter_section = $request->get('filter_section', '');
        $show_enrolled = $request->boolean('show_enrolled', false);

        // Get students already enrolled in this class
        $enrolledStudentIds = \App\Models\StudentClassEnrollment::where('class_id', $classId)
            ->where('is_active', true)
            ->pluck('student_id')
            ->toArray();

        // Build query for available students
        $query = \App\Models\Student::with(['user', 'schoolClass', 'enrolledClasses'])
            ->whereHas('user', function($q) {
                $q->where('role', 'student');
            });

        // Apply search filter
        if (!empty($search)) {
            $query->where(function($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                  ->orWhere('student_number', 'LIKE', "%{$search}%")
                  ->orWhere('email', 'LIKE', "%{$search}%")
                  ->orWhereHas('user', function($userQuery) use ($search) {
                      $userQuery->where('name', 'LIKE', "%{$search}%")
                               ->orWhere('student_number', 'LIKE', "%{$search}%")
                               ->orWhere('id_number', 'LIKE', "%{$search}%");
                  });
            });
        }

        // Apply department filter
        if (!empty($filter_department)) {
            $query->whereHas('user', function($q) use ($filter_department) {
                $q->where('department', $filter_department);
            });
        }

        // Apply section filter
        if (!empty($filter_section)) {
            $query->whereHas('user', function($q) use ($filter_section) {
                $q->where('section', $filter_section);
            });
        }

        // Filter out already enrolled students unless specifically requested
        if (!$show_enrolled) {
            $query->whereNotIn('id', $enrolledStudentIds);
        }

        // Apply sorting
        switch ($sort) {
            case 'student_number':
                $query->orderBy('student_number', $order);
                break;
            case 'department':
                $query->join('users', 'students.user_id', '=', 'users.id')
                      ->orderBy('users.department', $order)
                      ->select('students.*');
                break;
            case 'name':
            default:
                $query->orderBy('name', $order);
                break;
        }

        $students = $query->paginate(20);

        // Transform the data to include enrollment status
        $transformedStudents = $students->through(function ($student) use ($enrolledStudentIds) {
            return [
                'id' => $student->id,
                'name' => $student->name,
                'student_number' => $student->student_number,
                'email' => $student->email,
                'user' => $student->user ? [
                    'id' => $student->user->id,
                    'name' => $student->user->name,
                    'id_number' => $student->user->id_number,
                    'department' => $student->user->department,
                    'section' => $student->user->section,
                    'year_level' => $student->user->year_level,
                    'contact_number' => $student->user->contact_number,
                ] : null,
                'primary_class' => $student->schoolClass ? [
                    'id' => $student->schoolClass->id,
                    'class_name' => $student->schoolClass->class_name,
                    'subject' => $student->schoolClass->subject,
                ] : null,
                'enrolled_classes_count' => $student->enrolledClasses->count(),
                'is_enrolled_in_this_class' => in_array($student->id, $enrolledStudentIds),
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => $transformedStudents,
        ]);
    }

    /**
     * Get students enrolled in a specific class
     */
    public function getClassStudents(Request $request, string $classId)
    {
        $user = $request->user();
        $schoolClass = SchoolClass::findOrFail($classId);
        
        // Check permission
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $enrolledStudents = $schoolClass->enrolledStudents()
            ->withPivot(['enrolled_at', 'notes'])
            ->with(['user'])
            ->get();

        $transformedStudents = $enrolledStudents->map(function ($student) {
            return [
                'id' => $student->id,
                'name' => $student->name,
                'student_number' => $student->student_number,
                'email' => $student->email,
                'user' => $student->user ? [
                    'id' => $student->user->id,
                    'name' => $student->user->name,
                    'id_number' => $student->user->id_number,
                    'department' => $student->user->department,
                    'section' => $student->user->section,
                    'year_level' => $student->user->year_level,
                ] : null,
                'enrollment' => [
                    'enrolled_at' => $student->pivot->enrolled_at,
                    'notes' => $student->pivot->notes,
                    'is_primary' => $student->class_id == $student->pivot->class_id,
                ],
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => $transformedStudents,
        ]);
    }
}
