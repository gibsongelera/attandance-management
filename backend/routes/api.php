<?php

use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\AttendanceController;
use App\Http\Controllers\API\ReportController;
use App\Http\Controllers\API\SchoolClassController;
use App\Http\Controllers\API\StudentController;
use App\Http\Controllers\API\QrSessionController;
use App\Http\Controllers\API\MessageController;
use App\Http\Controllers\API\UserController;
use App\Http\Controllers\API\ProfileController;
use App\Http\Controllers\API\SettingsController;
use App\Http\Controllers\API\SubjectController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

// Authentication and public registration routes
Route::post('/login', [AuthController::class, 'login']);
Route::post('/register/student', [AuthController::class, 'registerStudent']);
Route::post('/register/teacher', [AuthController::class, 'registerTeacher']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    // Auth routes
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/user', [AuthController::class, 'user']);
    
    // School classes routes
    Route::apiResource('classes', SchoolClassController::class);
    
    // Students routes
    Route::apiResource('students', StudentController::class);
    
    // Attendance routes
    Route::apiResource('attendance', AttendanceController::class);
    Route::get('/attendance/class/{classId}/date/{date}', [AttendanceController::class, 'getClassAttendance']);
    Route::post('/attendance/save', [AttendanceController::class, 'saveAttendance']);
    Route::post('/attendance/time-out', [AttendanceController::class, 'markTimeOut']);
    
    // Report routes
    Route::get('/reports/attendance-summary', [ReportController::class, 'getAttendanceSummary']);
    Route::get('/reports/monthly', [ReportController::class, 'getMonthlyReport']);
    Route::get('/reports/daily-stats', [ReportController::class, 'getDailyStats']);
    Route::get('/reports/export', [ReportController::class, 'exportData']);
    Route::get('/reports/export-advanced', [ReportController::class, 'exportAdvanced']);
    Route::post('/reports/import-data', [ReportController::class, 'importData']);
    Route::get('/reports/print-report', [ReportController::class, 'printReport']);
    
    // QR Session routes
    Route::post('/qr-sessions/generate', [QrSessionController::class, 'generateSession']);
    Route::post('/qr-sessions/submit-attendance', [QrSessionController::class, 'submitAttendance']);
    Route::get('/qr-sessions/active', [QrSessionController::class, 'getActiveSessions']);
    Route::post('/qr-sessions/{sessionId}/stop', [QrSessionController::class, 'stopSession']);
    Route::get('/qr-sessions/{session}/download', [QrSessionController::class, 'downloadQR'])->name('qr.download');
    
    // Message routes
    Route::get('/messages/conversations', [MessageController::class, 'getConversations']);
    Route::get('/messages/contacts', [MessageController::class, 'getContactsList']);
    Route::get('/messages/unread-count', [MessageController::class, 'getUnreadCount']);
    Route::get('/messages/{userId}', [MessageController::class, 'getMessages']);
    Route::post('/messages/send', [MessageController::class, 'sendMessage']);
    
    // User management routes (for admin)
    Route::get('/users', [UserController::class, 'index']);
    Route::post('/users', [UserController::class, 'store']);
    Route::put('/users/{id}', [UserController::class, 'update']);
    Route::delete('/users/{id}', [UserController::class, 'destroy']);
    Route::get('/users/pending', [UserController::class, 'pending']);
    Route::post('/users/{id}/approve', [UserController::class, 'approve']);
    Route::post('/users/{id}/reject', [UserController::class, 'reject']);
    
    // Profile routes
    Route::get('/profile', [ProfileController::class, 'show']);
    Route::put('/profile', [ProfileController::class, 'update']);
    Route::post('/profile/picture', [ProfileController::class, 'uploadPicture']);
    
    // Settings routes (for admin)
    Route::get('/settings', [SettingsController::class, 'index']);
    Route::put('/settings', [SettingsController::class, 'update']);
    Route::post('/settings/logo', [SettingsController::class, 'uploadLogo']);
    
    // Dashboard stats
    Route::get('/reports/dashboard-stats', [ReportController::class, 'getDashboardStats']);
    
    // Student specific routes
    Route::get('/students/{studentId}/attendance', [StudentController::class, 'getAttendance']);
    Route::get('/students/{studentId}/classes', [StudentController::class, 'getClasses']);
    
    // Teacher specific routes
    Route::get('/teachers/{teacherId}/classes', [UserController::class, 'getTeacherClasses']);
    
    // Class management routes
    Route::post('/classes/{classId}/students', [SchoolClassController::class, 'assignStudent']);
    Route::delete('/classes/{classId}/students/{studentId}', [SchoolClassController::class, 'removeStudent']);
    Route::get('/classes/{classId}/available-students', [SchoolClassController::class, 'getAvailableStudents']);
    Route::get('/classes/{classId}/students', [SchoolClassController::class, 'getClassStudents']);
    Route::get('/classes/available-time-slots', [SchoolClassController::class, 'getAvailableTimeSlots']);
    
    // Subject management routes
    Route::apiResource('subjects', SubjectController::class);
    Route::post('/subjects/{subjectId}/students', [SubjectController::class, 'enrollStudent']);
    Route::delete('/subjects/{subjectId}/students/{studentId}', [SubjectController::class, 'removeStudent']);
    Route::get('/subjects/{subjectId}/available-students', [SubjectController::class, 'getAvailableStudents']);
});
