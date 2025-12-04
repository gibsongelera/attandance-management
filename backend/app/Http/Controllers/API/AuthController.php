<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Login user and return token
     */
    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        // Block login for users that are not yet approved
        if (isset($user->status) && $user->status !== 'active') {
            throw ValidationException::withMessages([
                'email' => ['Your account is not yet active. Please wait for admin approval.'],
            ]);
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'user' => $user,
            'token' => $token,
        ]);
    }

    /**
     * Public registration for students.
     * Creates a student user with status=pending and a linked Student record.
     */
    public function registerStudent(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
            'student_number' => 'nullable|string|max:255|unique:students,student_number',
            'id_number' => 'nullable|string|max:255|unique:users,id_number',
            'department' => 'nullable|string|max:255',
            'section' => 'nullable|string|max:255',
            'contact_number' => 'nullable|string|max:255',
            'year_level' => 'nullable|string|max:255',
        ]);

        // Create user with role=student and status=pending
        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => 'student',
            'status' => 'pending',
            'id_number' => $request->id_number,
            'student_number' => $request->student_number,
            'department' => $request->department,
            'section' => $request->section,
            'contact_number' => $request->contact_number,
            'year_level' => $request->year_level,
        ]);

        // Create linked student record
        $studentNumber = $request->student_number ?: $request->id_number ?: 'STU' . str_pad($user->id, 4, '0', STR_PAD_LEFT);

        \App\Models\Student::create([
            'user_id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'student_number' => $studentNumber,
            'class_id' => null,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Student registration submitted. Please wait for admin approval.',
        ], 201);
    }

    /**
     * Public registration for teachers.
     * Creates a teacher user with status=pending.
     */
    public function registerTeacher(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8|confirmed',
            'id_number' => 'nullable|string|max:255|unique:users,id_number',
            'department' => 'nullable|string|max:255',
            'contact_number' => 'nullable|string|max:255',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => 'teacher',
            'status' => 'pending',
            'id_number' => $request->id_number,
            'department' => $request->department,
            'contact_number' => $request->contact_number,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Teacher registration submitted. Please wait for admin approval.',
        ], 201);
    }

    /**
     * Logout user
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Successfully logged out',
        ]);
    }

    /**
     * Get authenticated user
     */
    public function user(Request $request)
    {
        return response()->json([
            'status' => 'success',
            'user' => $request->user(),
        ]);
    }
}
