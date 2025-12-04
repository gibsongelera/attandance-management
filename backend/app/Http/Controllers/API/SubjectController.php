<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Subject;
use App\Models\Student;
use App\Models\SubjectEnrollment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class SubjectController extends Controller
{
    /**
     * Display a listing of subjects.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        
        $query = Subject::with(['teacher', 'students']);
        
        // Filter based on user role
        if ($user->role === 'teacher') {
            $query->where('teacher_id', $user->id);
        } elseif ($user->role === 'student') {
            // Get subjects the student is enrolled in
            $studentRecord = Student::where('email', $user->email)->first();
            if ($studentRecord) {
                $query->whereHas('students', function ($q) use ($studentRecord) {
                    $q->where('student_id', $studentRecord->id);
                });
            }
        }
        
        $subjects = $query->get();
        
        return response()->json([
            'status' => 'success',
            'subjects' => $subjects,
        ]);
    }

    /**
     * Store a newly created subject.
     */
    public function store(Request $request)
    {
        $user = $request->user();
        
        // Only teachers and admins can create subjects
        if (!in_array($user->role, ['teacher', 'admin'])) {
            return response()->json([
                'status' => 'error',
                'message' => 'Only teachers and admins can create subjects',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'subject_name' => 'required|string|max:255',
            'subject_code' => 'required|string|max:10|unique:subjects',
            'description' => 'nullable|string',
            'schedule' => 'nullable|array',
            'schedule.*.day' => 'required_with:schedule|string|in:Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday',
            'schedule.*.time_start' => 'required_with:schedule|date_format:H:i',
            'schedule.*.time_end' => 'required_with:schedule|date_format:H:i',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();
        
        // For teachers, assign themselves as the teacher
        if ($user->role === 'teacher') {
            $data['teacher_id'] = $user->id;
        }

        $subject = Subject::create($data);
        $subject->load(['teacher', 'students']);

        return response()->json([
            'status' => 'success',
            'message' => 'Subject created successfully',
            'subject' => $subject,
        ], 201);
    }

    /**
     * Display the specified subject.
     */
    public function show(Request $request, string $id)
    {
        $user = $request->user();
        
        $subject = Subject::with(['teacher', 'students.user'])->find($id);
        
        if (!$subject) {
            return response()->json([
                'status' => 'error',
                'message' => 'Subject not found',
            ], 404);
        }

        // Check if user has access to this subject
        if ($user->role === 'teacher' && $subject->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have access to this subject',
            ], 403);
        }

        if ($user->role === 'student') {
            $studentRecord = Student::where('email', $user->email)->first();
            if (!$studentRecord || !$subject->students->contains('id', $studentRecord->id)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'You are not enrolled in this subject',
                ], 403);
            }
        }

        return response()->json([
            'status' => 'success',
            'subject' => $subject,
        ]);
    }

    /**
     * Update the specified subject.
     */
    public function update(Request $request, string $id)
    {
        $user = $request->user();
        
        $subject = Subject::find($id);
        
        if (!$subject) {
            return response()->json([
                'status' => 'error',
                'message' => 'Subject not found',
            ], 404);
        }

        // Check permissions
        if ($user->role === 'teacher' && $subject->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have permission to update this subject',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'subject_name' => 'sometimes|string|max:255',
            'subject_code' => 'sometimes|string|max:10|unique:subjects,subject_code,' . $id,
            'description' => 'nullable|string',
            'schedule' => 'nullable|array',
            'schedule.*.day' => 'required_with:schedule|string|in:Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday',
            'schedule.*.time_start' => 'required_with:schedule|date_format:H:i',
            'schedule.*.time_end' => 'required_with:schedule|date_format:H:i',
            'teacher_id' => 'sometimes|exists:users,id',
            'is_active' => 'sometimes|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();
        
        // Only admins can change teacher assignment
        if (isset($data['teacher_id']) && $user->role !== 'admin') {
            unset($data['teacher_id']);
        }

        $subject->update($data);
        $subject->load(['teacher', 'students']);

        return response()->json([
            'status' => 'success',
            'message' => 'Subject updated successfully',
            'subject' => $subject,
        ]);
    }

    /**
     * Remove the specified subject.
     */
    public function destroy(Request $request, string $id)
    {
        $user = $request->user();
        
        // Only admins can delete subjects
        if ($user->role !== 'admin') {
            return response()->json([
                'status' => 'error',
                'message' => 'Only admins can delete subjects',
            ], 403);
        }

        $subject = Subject::find($id);
        
        if (!$subject) {
            return response()->json([
                'status' => 'error',
                'message' => 'Subject not found',
            ], 404);
        }

        $subject->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Subject deleted successfully',
        ]);
    }

    /**
     * Enroll a student in a subject.
     */
    public function enrollStudent(Request $request, string $subjectId)
    {
        $user = $request->user();
        
        $subject = Subject::find($subjectId);
        
        if (!$subject) {
            return response()->json([
                'status' => 'error',
                'message' => 'Subject not found',
            ], 404);
        }

        // Check permissions
        if ($user->role === 'teacher' && $subject->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have permission to enroll students in this subject',
            ], 403);
        }

        if (!in_array($user->role, ['teacher', 'admin'])) {
            return response()->json([
                'status' => 'error',
                'message' => 'Only teachers and admins can enroll students',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'student_id' => 'required|exists:students,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $studentId = $request->student_id;
        
        // Check if already enrolled
        $existingEnrollment = SubjectEnrollment::where('subject_id', $subjectId)
                                              ->where('student_id', $studentId)
                                              ->first();

        if ($existingEnrollment) {
            return response()->json([
                'status' => 'error',
                'message' => 'Student is already enrolled in this subject',
            ], 400);
        }

        SubjectEnrollment::create([
            'subject_id' => $subjectId,
            'student_id' => $studentId,
            'enrolled_at' => now(),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Student enrolled successfully',
        ]);
    }

    /**
     * Remove a student from a subject.
     */
    public function removeStudent(Request $request, string $subjectId, string $studentId)
    {
        $user = $request->user();
        
        $subject = Subject::find($subjectId);
        
        if (!$subject) {
            return response()->json([
                'status' => 'error',
                'message' => 'Subject not found',
            ], 404);
        }

        // Check permissions
        if ($user->role === 'teacher' && $subject->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have permission to remove students from this subject',
            ], 403);
        }

        if (!in_array($user->role, ['teacher', 'admin'])) {
            return response()->json([
                'status' => 'error',
                'message' => 'Only teachers and admins can remove students',
            ], 403);
        }

        $enrollment = SubjectEnrollment::where('subject_id', $subjectId)
                                      ->where('student_id', $studentId)
                                      ->first();

        if (!$enrollment) {
            return response()->json([
                'status' => 'error',
                'message' => 'Student is not enrolled in this subject',
            ], 404);
        }

        $enrollment->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Student removed from subject successfully',
        ]);
    }

    /**
     * Get all available students for enrollment.
     */
    public function getAvailableStudents(Request $request, string $subjectId)
    {
        $user = $request->user();
        
        $subject = Subject::find($subjectId);
        
        if (!$subject) {
            return response()->json([
                'status' => 'error',
                'message' => 'Subject not found',
            ], 404);
        }

        // Check permissions
        if ($user->role === 'teacher' && $subject->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'You do not have access to this subject',
            ], 403);
        }

        if (!in_array($user->role, ['teacher', 'admin'])) {
            return response()->json([
                'status' => 'error',
                'message' => 'Only teachers and admins can view available students',
            ], 403);
        }

        // Get students not enrolled in this subject
        $enrolledStudentIds = SubjectEnrollment::where('subject_id', $subjectId)
                                             ->pluck('student_id');

        $availableStudents = Student::whereNotIn('id', $enrolledStudentIds)
                                   ->with('user')
                                   ->get();

        return response()->json([
            'status' => 'success',
            'students' => $availableStudents,
        ]);
    }
}
