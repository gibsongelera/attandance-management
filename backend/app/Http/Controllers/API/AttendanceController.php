<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\SchoolClass;
use App\Models\Student;
use Illuminate\Http\Request;

class AttendanceController extends Controller
{
    /**
     * Display attendance records
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $classId = $request->query('class_id');
        $date = $request->query('date');
        
        $query = Attendance::with(['student', 'schoolClass']);
        
        // Filter by class if provided
        if ($classId) {
            $schoolClass = SchoolClass::findOrFail($classId);
            
            // Check if user has permission to view this class's attendance
            if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized',
                ], 403);
            }
            
            $query->where('class_id', $classId);
        } else {
            // If no class specified, filter by user's classes for teachers
            if ($user->role === 'teacher') {
                $userClassIds = $user->classes()->pluck('id');
                $query->whereIn('class_id', $userClassIds);
            }
        }
        
        // Filter by date if provided
        if ($date) {
            $query->whereDate('date', $date);
        }
        
        $attendance = $query->orderBy('date', 'desc')->get();
        
        return response()->json([
            'status' => 'success',
            'data' => $attendance,
        ]);
    }

    /**
     * Get attendance for specific class and date
     */
    public function getClassAttendance(Request $request, $classId, $date)
    {
        $user = $request->user();
        $schoolClass = SchoolClass::with(['enrolledStudents.user'])->findOrFail($classId);
        
        // Check if user has permission to view this class's attendance
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }
        
        $students = $schoolClass->enrolledStudents;
        $attendanceRecords = Attendance::where('class_id', $classId)
            ->whereDate('date', $date)
            ->get()
            ->keyBy('student_id');
        
        $attendanceData = $students->map(function ($student) use ($attendanceRecords, $date, $classId) {
            $attendance = $attendanceRecords->get($student->id);
            
            return [
                'student_id' => $student->id,
                'student_name' => $student->name,
                'student_number' => $student->student_number,
                'status' => $attendance ? $attendance->status : null,
                'time_in' => $attendance && $attendance->time_in ? $attendance->time_in->format('H:i') : null,
                'time_out' => $attendance && $attendance->time_out ? $attendance->time_out->format('H:i') : null,
                'notes' => $attendance ? $attendance->notes : null,
                'attendance_id' => $attendance ? $attendance->id : null,
            ];
        });
        
        return response()->json([
            'status' => 'success',
            'data' => [
                'class' => $schoolClass,
                'date' => $date,
                'attendance' => $attendanceData,
            ],
        ]);
    }

    /**
     * Store or update attendance records
     */
    public function saveAttendance(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:school_classes,id',
            'date' => 'required|date',
            'attendance' => 'required|array',
            'attendance.*.student_id' => 'required|exists:students,id',
            'attendance.*.status' => 'required|in:present,absent,late',
            'attendance.*.notes' => 'nullable|string',
        ]);

        $user = $request->user();
        $schoolClass = SchoolClass::findOrFail($request->class_id);
        
        // Check if user has permission to save attendance for this class
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $savedAttendance = [];
        
        foreach ($request->attendance as $attendanceData) {
            $attendance = Attendance::updateOrCreate(
                [
                    'student_id' => $attendanceData['student_id'],
                    'class_id' => $request->class_id,
                    'date' => $request->date,
                ],
                [
                    'status' => $attendanceData['status'],
                    'notes' => $attendanceData['notes'] ?? null,
                ]
            );
            
            $attendance->load(['student', 'schoolClass']);
            $savedAttendance[] = $attendance;
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Attendance saved successfully',
            'data' => $savedAttendance,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'student_id' => 'required|exists:students,id',
            'class_id' => 'required|exists:school_classes,id',
            'date' => 'required|date',
            'status' => 'required|in:present,absent,late',
            'notes' => 'nullable|string',
        ]);

        $user = $request->user();
        $schoolClass = SchoolClass::findOrFail($request->class_id);
        
        // Check if user has permission to create attendance for this class
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $attendance = Attendance::create($request->all());
        $attendance->load(['student', 'schoolClass']);

        return response()->json([
            'status' => 'success',
            'data' => $attendance,
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, string $id)
    {
        $user = $request->user();
        $attendance = Attendance::with(['student', 'schoolClass'])->findOrFail($id);
        
        // Check if user has permission to view this attendance record
        if ($user->role === 'teacher' && $attendance->schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        return response()->json([
            'status' => 'success',
            'data' => $attendance,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $user = $request->user();
        $attendance = Attendance::with('schoolClass')->findOrFail($id);
        
        // Check if user has permission to update this attendance record
        if ($user->role === 'teacher' && $attendance->schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $request->validate([
            'student_id' => 'sometimes|required|exists:students,id',
            'class_id' => 'sometimes|required|exists:school_classes,id',
            'date' => 'sometimes|required|date',
            'status' => 'sometimes|required|in:present,absent,late',
            'notes' => 'nullable|string',
        ]);

        $attendance->update($request->all());
        $attendance->load(['student', 'schoolClass']);

        return response()->json([
            'status' => 'success',
            'data' => $attendance,
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, string $id)
    {
        $user = $request->user();
        $attendance = Attendance::with('schoolClass')->findOrFail($id);
        
        // Check if user has permission to delete this attendance record
        if ($user->role === 'teacher' && $attendance->schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $attendance->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Attendance record deleted successfully',
        ]);
    }

    /**
     * Mark time out for a student's attendance
     */
    public function markTimeOut(Request $request)
    {
        $user = $request->user();
        $request->validate([
            'class_id' => 'required|exists:school_classes,id',
            'date' => 'nullable|date', // Defaults to today if not provided
        ]);

        $date = $request->date ? \Carbon\Carbon::parse($request->date)->toDateString() : \Carbon\Carbon::now()->toDateString();
        
        // Find student record for the authenticated user
        $student = null;
        if ($user->role === 'student') {
            $student = $user->student;
            if (!$student) {
                $student = Student::where('email', $user->email)->first();
            }
            if (!$student) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Student record not found',
                ], 404);
            }
        } else {
            return response()->json([
                'status' => 'error',
                'message' => 'Only students can mark time out',
            ], 403);
        }

        // Find today's attendance record
        $attendance = Attendance::where('student_id', $student->id)
            ->where('class_id', $request->class_id)
            ->whereDate('date', $date)
            ->first();

        if (!$attendance) {
            return response()->json([
                'status' => 'error',
                'message' => 'No attendance record found for today. Please mark time in first.',
            ], 404);
        }

        if ($attendance->time_out) {
            return response()->json([
                'status' => 'error',
                'message' => 'Time out already recorded for today',
            ], 400);
        }

        // Update with time out
        $attendance->update([
            'time_out' => \Carbon\Carbon::now(),
        ]);

        $attendance = $attendance->fresh(['student', 'schoolClass']);
        return response()->json([
            'status' => 'success',
            'message' => 'Time out recorded successfully',
            'data' => [
                'id' => $attendance->id,
                'student_id' => $attendance->student_id,
                'class_id' => $attendance->class_id,
                'date' => $attendance->date->format('Y-m-d'),
                'status' => $attendance->status,
                'time_in' => $attendance->time_in ? $attendance->time_in->format('H:i') : null,
                'time_out' => $attendance->time_out ? $attendance->time_out->format('H:i') : null,
                'notes' => $attendance->notes,
                'student' => $attendance->student,
                'schoolClass' => $attendance->schoolClass,
            ],
        ]);
    }
}
