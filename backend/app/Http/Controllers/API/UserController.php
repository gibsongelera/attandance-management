<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\StudentClassEnrollment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class UserController extends Controller
{
    /**
     * Display a listing of users.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        
        // Only admins can view all users
        if ($user->role !== 'admin') {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }
        
        $users = User::with(['classes.students', 'student.schoolClass', 'student.subjects'])->get()->map(function ($user) {
            $data = [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'status' => $user->status ?? 'active',
                'id_number' => $user->id_number,
                'student_number' => $user->student_number,
                'department' => $user->department,
                'section' => $user->section,
                'contact_number' => $user->contact_number,
                'year_level' => $user->year_level,
                'profile_picture' => $user->profile_picture,
                'created_at' => $user->created_at,
                'classes_count' => $user->classes->count(),
            ];
            
            // Add role-specific data for UI display
            if ($user->role === 'teacher') {
                $data['students_count'] = $user->classes()->withCount('enrolledStudents')->get()->sum('enrolled_students_count');
                $data['subjects_count'] = $user->subjects->count();
            }
            
            // Add student-specific data
            if ($user->role === 'student' && $user->student) {
                $data['student_id'] = $user->student->id;
                $data['class_id'] = $user->student->class_id;
                $data['school_class'] = $user->student->schoolClass ? [
                    'id' => $user->student->schoolClass->id,
                    'class_name' => $user->student->schoolClass->class_name,
                    'subject' => $user->student->schoolClass->subject,
                    'teacher' => $user->student->schoolClass->teacher ? $user->student->schoolClass->teacher->name : null,
                ] : null;
                $data['subjects_enrolled'] = $user->student->subjects->count();
                
                // Get attendance stats
                $attendanceRecords = $user->student->attendances;
                $totalClasses = $attendanceRecords->count();
                $presentCount = $attendanceRecords->where('status', 'present')->count();
                $lateCount = $attendanceRecords->where('status', 'late')->count();
                $attendanceRate = $totalClasses > 0 ? 
                    round(($presentCount + $lateCount) / $totalClasses * 100, 2) : 0;
                
                $data['attendance_stats'] = [
                    'total_classes' => $totalClasses,
                    'present_count' => $presentCount,
                    'late_count' => $lateCount,
                    'absent_count' => $attendanceRecords->where('status', 'absent')->count(),
                    'attendance_rate' => $attendanceRate,
                ];
            }
            
            return $data;
        });
        
        return response()->json([
            'status' => 'success',
            'data' => $users,
        ]);
    }

    /**
     * Store a newly created user.
     */
    public function store(Request $request)
    {
        $user = $request->user();
        
        // Only admins can create users
        if ($user->role !== 'admin') {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        try {
            $request->validate([
                'name' => 'required|string|max:255',
                'email' => 'required|string|email|max:255|unique:users',
                'password' => 'required|string|min:8',
                'role' => 'required|in:admin,teacher,student',
                'id_number' => 'nullable|string|max:255|unique:users,id_number',
                'student_number' => 'nullable|string|max:255|unique:students,student_number',
                'department' => 'nullable|string|max:255',
                'section' => 'nullable|string|max:255',
                'contact_number' => 'nullable|string|max:255',
                'year_level' => 'nullable|string|max:255',
                'class_id' => 'nullable|exists:school_classes,id',
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            Log::error('User creation validation failed: ', [
                'errors' => $e->errors(),
                'request_data' => $request->all()
            ]);
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        }

        try {
            // Admin-created users are immediately active
            $userData = [
                'name' => $request->name,
                'email' => $request->email,
                'password' => Hash::make($request->password),
                'role' => $request->role,
                'status' => 'active',
                'id_number' => $request->id_number,
                'student_number' => $request->student_number,
                'department' => $request->department,
                'section' => $request->section,
                'contact_number' => $request->contact_number,
                'year_level' => $request->year_level,
            ];

            $newUser = User::create($userData);

            // If creating a student, also create student record
            if ($request->role === 'student') {
                $studentData = [
                    'user_id' => $newUser->id,
                    'name' => $request->name,
                    'email' => $request->email,
                    'student_number' => $request->student_number ?: $request->id_number ?: 'STU' . str_pad($newUser->id, 4, '0', STR_PAD_LEFT),
                    'class_id' => $request->class_id,
                ];
                
                $student = \App\Models\Student::create($studentData);
                $newUser->load('student.schoolClass');
            }
        } catch (\Exception $e) {
            Log::error('User creation failed: ' . $e->getMessage(), [
                'request_data' => $request->all(),
                'stack_trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to create user: ' . $e->getMessage(),
                'details' => config('app.debug') ? $e->getTraceAsString() : 'Check server logs for more details'
            ], 500);
        }

        $responseData = [
            'id' => $newUser->id,
            'name' => $newUser->name,
            'email' => $newUser->email,
            'role' => $newUser->role,
            'id_number' => $newUser->id_number,
            'student_number' => $newUser->student_number,
            'department' => $newUser->department,
            'section' => $newUser->section,
            'contact_number' => $newUser->contact_number,
            'year_level' => $newUser->year_level,
            'created_at' => $newUser->created_at,
            'classes_count' => 0,
        ];

        // Add student-specific data if applicable
        if ($request->role === 'student' && isset($student)) {
            $responseData['student_id'] = $student->id;
            $responseData['class_id'] = $student->class_id;
            $responseData['school_class'] = $newUser->student && $newUser->student->schoolClass ? [
                'id' => $newUser->student->schoolClass->id,
                'class_name' => $newUser->student->schoolClass->class_name,
                'subject' => $newUser->student->schoolClass->subject,
            ] : null;
        }

        return response()->json([
            'status' => 'success',
            'message' => 'User created successfully',
            'data' => $responseData,
        ], 201);
    }

    /**
     * Display the specified user.
     */
    public function show(Request $request, string $id)
    {
        $user = $request->user();
        
        // Only admins can view other users
        if ($user->role !== 'admin' && $user->id != $id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $targetUser = User::with('classes')->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'data' => [
                'id' => $targetUser->id,
                'name' => $targetUser->name,
                'email' => $targetUser->email,
                'role' => $targetUser->role,
                'created_at' => $targetUser->created_at,
                'classes_count' => $targetUser->classes->count(),
            ],
        ]);
    }

    /**
     * Update the specified user.
     */
    public function update(Request $request, string $id)
    {
        $user = $request->user();
        
        // Only admins can update other users, users can update themselves
        if ($user->role !== 'admin' && $user->id != $id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $targetUser = User::findOrFail($id);

        try {
            // Build validation rules dynamically
            $rules = [
                'name' => 'sometimes|required|string|max:255',
                'email' => ['sometimes', 'required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($targetUser->id)],
                'password' => 'sometimes|nullable|string|min:8',
                'role' => 'sometimes|required|in:admin,teacher,student',
                'id_number' => ['sometimes', 'nullable', 'string', 'max:255', Rule::unique('users')->ignore($targetUser->id)],
                'department' => 'sometimes|nullable|string|max:255',
                'section' => 'sometimes|nullable|string|max:255',
                'contact_number' => 'sometimes|nullable|string|max:255',
                'year_level' => 'sometimes|nullable|string|max:255',
                'class_id' => 'sometimes|nullable|exists:school_classes,id',
            ];
            
            // Handle student_number validation - ignore current user's student record if it exists
            if ($targetUser->student) {
                $rules['student_number'] = ['sometimes', 'nullable', 'string', 'max:255', Rule::unique('students')->ignore($targetUser->student->id)];
            } else {
                $rules['student_number'] = 'sometimes|nullable|string|max:255|unique:students,student_number';
            }
            
            $request->validate($rules);
        } catch (\Illuminate\Validation\ValidationException $e) {
            Log::error('User update validation failed: ', [
                'errors' => $e->errors(),
                'request_data' => $request->all(),
                'user_id' => $id
            ]);
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        }

        $updateData = [];
        
        if ($request->has('name')) {
            $updateData['name'] = $request->name;
        }
        
        if ($request->has('email')) {
            $updateData['email'] = $request->email;
        }
        
        if ($request->has('password') && !empty($request->password)) {
            $updateData['password'] = Hash::make($request->password);
        }
        
        // Only admins can change roles
        if ($request->has('role') && $user->role === 'admin') {
            $updateData['role'] = $request->role;
        }

        // Handle additional profile fields
        if ($request->has('id_number')) {
            $updateData['id_number'] = $request->id_number;
        }
        
        if ($request->has('student_number')) {
            $updateData['student_number'] = $request->student_number;
        }
        
        if ($request->has('department')) {
            $updateData['department'] = $request->department;
        }
        
        if ($request->has('section')) {
            $updateData['section'] = $request->section;
        }
        
        if ($request->has('contact_number')) {
            $updateData['contact_number'] = $request->contact_number;
        }
        
        if ($request->has('year_level')) {
            $updateData['year_level'] = $request->year_level;
        }

        try {
            DB::transaction(function () use ($targetUser, $updateData, $request) {
                $targetUser->update($updateData);
                
                // Update student record if user is a student
                if ($targetUser->role === 'student') {
                    $student = $targetUser->student;
                    if (!$student) {
                        // Try to find existing student by email
                        $student = \App\Models\Student::where('email', $targetUser->email)->first();
                    }
                    
                    if (!$student) {
                        // Create student record if it doesn't exist
                        $studentData = [
                            'user_id' => $targetUser->id,
                            'name' => $targetUser->name,
                            'email' => $targetUser->email,
                            'student_number' => $targetUser->student_number ?: $targetUser->id_number ?: 'STU' . str_pad($targetUser->id, 4, '0', STR_PAD_LEFT),
                            'class_id' => $request->class_id ?? null,
                        ];
                        $student = \App\Models\Student::create($studentData);
                    } else {
                        // Update existing student record
                        $studentUpdateData = [];
                        if ($request->has('name')) {
                            $studentUpdateData['name'] = $request->name;
                        }
                        if ($request->has('email')) {
                            $studentUpdateData['email'] = $request->email;
                        }
                        if ($request->has('student_number') && !empty($request->student_number)) {
                            $studentUpdateData['student_number'] = $request->student_number;
                        } elseif ($request->has('student_number') && empty($request->student_number)) {
                            // Generate a new student number if empty is provided
                            $studentUpdateData['student_number'] = $targetUser->id_number ?: 'STU' . str_pad($targetUser->id, 4, '0', STR_PAD_LEFT);
                        }
                        if ($request->has('class_id')) {
                            $studentUpdateData['class_id'] = $request->class_id;
                        }
                        
                        // Update user_id if not set
                        if (!$student->user_id) {
                            $studentUpdateData['user_id'] = $targetUser->id;
                        }
                        
                        if (!empty($studentUpdateData)) {
                            $student->update($studentUpdateData);
                        }
                    }
                    
                    // Handle class assignment with the new enrollment system
                    if ($request->has('class_id') && !empty($request->class_id)) {
                        // Check if student is already enrolled in this class
                        $existingEnrollment = StudentClassEnrollment::where('student_id', $student->id)
                            ->where('class_id', $request->class_id)
                            ->first();
                            
                        if (!$existingEnrollment) {
                            // Create new enrollment
                            StudentClassEnrollment::create([
                                'student_id' => $student->id,
                                'class_id' => $request->class_id,
                                'enrolled_at' => now(),
                                'is_active' => true,
                                'notes' => 'Assigned via admin panel',
                            ]);
                        } elseif (!$existingEnrollment->is_active) {
                            // Re-activate existing enrollment
                            $existingEnrollment->update([
                                'is_active' => true,
                                'enrolled_at' => now(),
                                'notes' => 'Re-assigned via admin panel',
                            ]);
                        }
                    }
                }
            });
        } catch (\Exception $e) {
            Log::error('User update failed: ' . $e->getMessage(), [
                'user_id' => $id,
                'request_data' => $request->all(),
                'stack_trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to update user: ' . $e->getMessage(),
                'details' => config('app.debug') ? $e->getTraceAsString() : 'Check server logs for more details'
            ], 500);
        }
        
        $targetUser->load(['classes', 'student.schoolClass', 'student.subjects', 'student.enrolledClasses']);

        $responseData = [
            'id' => $targetUser->id,
            'name' => $targetUser->name,
            'email' => $targetUser->email,
            'role' => $targetUser->role,
            'id_number' => $targetUser->id_number,
            'student_number' => $targetUser->student_number,
            'department' => $targetUser->department,
            'section' => $targetUser->section,
            'contact_number' => $targetUser->contact_number,
            'year_level' => $targetUser->year_level,
            'profile_picture' => $targetUser->profile_picture,
            'created_at' => $targetUser->created_at,
            'classes_count' => $targetUser->classes->count(),
        ];

        // Add student-specific data if applicable
        if ($targetUser->role === 'student' && $targetUser->student) {
            $responseData['student_id'] = $targetUser->student->id;
            $responseData['class_id'] = $targetUser->student->class_id;
            $responseData['school_class'] = $targetUser->student->schoolClass ? [
                'id' => $targetUser->student->schoolClass->id,
                'class_name' => $targetUser->student->schoolClass->class_name,
                'subject' => $targetUser->student->schoolClass->subject,
                'teacher' => $targetUser->student->schoolClass->teacher ? $targetUser->student->schoolClass->teacher->name : null,
            ] : null;
            $responseData['subjects_enrolled'] = $targetUser->student->subjects->count();
            $responseData['enrolled_classes'] = $targetUser->student->enrolledClasses->map(function($class) {
                return [
                    'id' => $class->id,
                    'class_name' => $class->class_name,
                    'subject' => $class->subject,
                    'enrolled_at' => $class->pivot->enrolled_at,
                    'is_active' => $class->pivot->is_active,
                ];
            });
            $responseData['enrolled_classes_count'] = $targetUser->student->enrolledClasses->count();
        }

        return response()->json([
            'status' => 'success',
            'message' => 'User updated successfully',
            'data' => $responseData,
        ]);
    }

    /**
     * Remove the specified user.
     */
    public function destroy(Request $request, string $id)
    {
        $user = $request->user();
        
        // Only admins can delete users
        if ($user->role !== 'admin') {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        // Prevent self-deletion
        if ($user->id == $id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Cannot delete your own account',
            ], 400);
        }

        $targetUser = User::findOrFail($id);
        $targetUser->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'User deleted successfully',
        ]);
    }

    /**
     * Get classes for a teacher
     */
    public function getTeacherClasses(Request $request, string $teacherId)
    {
        $user = $request->user();
        
        // Check permissions
        if ($user->role !== 'admin' && $user->id != $teacherId) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $teacher = User::findOrFail($teacherId);
        
        if ($teacher->role !== 'teacher') {
            return response()->json([
                'status' => 'error',
                'message' => 'User is not a teacher',
            ], 400);
        }

        $classes = $teacher->classes()->with(['enrolledStudents.user', 'attendances'])->get()->map(function ($class) {
            // Calculate average attendance for the class
            $totalAttendanceRecords = $class->attendances->count();
            $presentRecords = $class->attendances->whereIn('status', ['present', 'late'])->count();
            $avgAttendance = $totalAttendanceRecords > 0 ? 
                round(($presentRecords / $totalAttendanceRecords) * 100, 1) : 0;

            return [
                'id' => $class->id,
                'class_name' => $class->class_name,
                'subject' => $class->subject,
                'description' => $class->description,
                'students_count' => $class->enrolledStudents->count(),
                'avg_attendance' => $avgAttendance,
                'trend' => '+' . rand(0, 5) . '.' . rand(0, 9) . '%', // Mock trend for now
                'created_at' => $class->created_at,
                'students' => $class->enrolledStudents->map(function ($student) {
                    return [
                        'id' => $student->id,
                        'name' => $student->name,
                        'student_number' => $student->student_number,
                        'email' => $student->email,
                    ];
                }),
            ];
        });

        return response()->json([
            'status' => 'success',
            'data' => $classes,
        ]);
    }

    /**
     * Get users pending approval (admin only)
     */
    public function pending(Request $request)
    {
        $user = $request->user();

        if ($user->role !== 'admin') {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $pendingUsers = User::where('status', 'pending')->get();

        return response()->json([
            'status' => 'success',
            'data' => $pendingUsers,
        ]);
    }

    /**
     * Approve a pending user (admin only)
     */
    public function approve(Request $request, string $id)
    {
        $user = $request->user();

        if ($user->role !== 'admin') {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $targetUser = User::findOrFail($id);
        $targetUser->status = 'active';
        $targetUser->save();

        return response()->json([
            'status' => 'success',
            'message' => 'User approved successfully',
            'data' => $targetUser,
        ]);
    }

    /**
     * Reject (delete) a pending user (admin only)
     */
    public function reject(Request $request, string $id)
    {
        $user = $request->user();

        if ($user->role !== 'admin') {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $targetUser = User::findOrFail($id);

        // Only allow rejecting pending users
        if ($targetUser->status !== 'pending') {
            return response()->json([
                'status' => 'error',
                'message' => 'Only pending users can be rejected',
            ], 400);
        }

        $targetUser->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'User rejected and removed successfully',
        ]);
    }
}
