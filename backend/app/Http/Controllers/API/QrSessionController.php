<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\QrSession;
use App\Models\Attendance;
use App\Models\Student;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;
use Carbon\Carbon;

class QrSessionController extends Controller
{
    /**
     * Generate a new QR session for attendance
     */
    public function generateSession(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:school_classes,id',
        ]);

        $user = $request->user();
        
        // Check if user is a teacher
        if ($user->role !== 'teacher') {
            return response()->json([
                'status' => 'error',
                'message' => 'Only teachers can generate QR sessions',
            ], 403);
        }

        // Expire any existing active sessions for this class
        QrSession::where('class_id', $request->class_id)
                 ->where('teacher_id', $user->id)
                 ->where('is_active', true)
                 ->update(['is_active' => false]);

        // Create new session
        $sessionId = Str::uuid();
        $expiresAt = Carbon::now()->addMinutes(15); // 15 minutes expiry

        $qrSession = QrSession::create([
            'session_id' => $sessionId,
            'class_id' => $request->class_id,
            'teacher_id' => $user->id,
            'expires_at' => $expiresAt,
            'is_active' => true,
        ]);

        // Generate QR code data
        $qrData = json_encode([
            'sessionId' => $qrSession->session_id,
            'classId' => $qrSession->class_id,
            'teacherId' => $qrSession->teacher_id,
            'timestamp' => now()->toISOString(),
            'expiresAt' => $qrSession->expires_at->toISOString(),
        ]);

        // Generate QR code image using a simple approach
        $qrImageData = $this->generateQRCodeImage($qrData, $qrSession->session_id);
        
        // Ensure URL is absolute
        $qrUrl = $qrImageData['url'];
        if (!str_starts_with($qrUrl, 'http')) {
            $qrUrl = url($qrUrl);
        }
        
        return response()->json([
            'status' => 'success',
            'session' => [
                'session_id' => $qrSession->session_id,
                'class_id' => $qrSession->class_id,
                'teacher_id' => $qrSession->teacher_id,
                'expires_at' => $qrSession->expires_at->toISOString(),
                'qr_data' => $qrData,
                'qr_image_url' => $qrUrl,
                'qr_image_path' => $qrImageData['path'],
                'download_url' => route('qr.download', ['session' => $qrSession->session_id]),
            ],
        ]);
    }

    /**
     * Submit attendance via QR scan
     */
    public function submitAttendance(Request $request)
    {
        // Validate only session_id, student_id is optional and will be derived from user
        $request->validate([
            'session_id' => 'required|string',
            'student_id' => 'nullable|integer', // Optional, will be ignored for students
        ]);

        $user = $request->user();
        
        // Check if user is a student or admin
        if (!in_array($user->role, ['student', 'admin'])) {
            return response()->json([
                'status' => 'error',
                'message' => 'Only students and admins can submit attendance',
            ], 403);
        }

        // Find the QR session
        $qrSession = QrSession::where('session_id', $request->session_id)
                             ->where('is_active', true)
                             ->first();

        if (!$qrSession) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid or expired QR session',
            ], 400);
        }

        // Check if session is still valid
        if (!$qrSession->isValid()) {
            $qrSession->expire();
            return response()->json([
                'status' => 'error',
                'message' => 'QR session has expired',
            ], 400);
        }

        // Find or create student record
        $student = null;
        
        if ($user->role === 'student') {
            // For students, always use their own student record, ignore passed student_id
            $student = $user->student;
            if (!$student) {
                // Try to find by email
                $student = Student::where('email', $user->email)->first();
            }
            
            if (!$student) {
                // Create new student record
                $student = Student::create([
                    'user_id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'student_number' => $user->student_number ?: $user->id_number ?: 'STU' . str_pad($user->id, 4, '0', STR_PAD_LEFT),
                    'class_id' => null,
                ]);
            }
        } elseif ($user->role === 'admin' && $request->has('student_id') && $request->student_id) {
            // Only admins can specify a different student_id
            $student = Student::find($request->student_id);
        }

        if (!$student) {
            return response()->json([
                'status' => 'error',
                'message' => 'Student record not found',
            ], 404);
        }

        // Check if attendance already exists for today
        $today = Carbon::now()->toDateString();
        $currentTime = Carbon::now();
        $existingAttendance = Attendance::where('student_id', $student->id)
                                       ->where('class_id', $qrSession->class_id)
                                       ->whereDate('date', $today)
                                       ->first();

        if ($existingAttendance) {
            // If attendance exists but no time_out, allow time_out to be set
            if (!$existingAttendance->time_out) {
                $existingAttendance->update([
                    'time_out' => $currentTime,
                ]);
                
                $attendance = $existingAttendance->fresh();
                return response()->json([
                    'status' => 'success',
                    'message' => 'Time out recorded successfully',
                    'attendance' => [
                        'id' => $attendance->id,
                        'student_id' => $attendance->student_id,
                        'class_id' => $attendance->class_id,
                        'date' => $attendance->date->format('Y-m-d'),
                        'status' => $attendance->status,
                        'time_in' => $attendance->time_in ? $attendance->time_in->format('H:i') : null,
                        'time_out' => $attendance->time_out ? $attendance->time_out->format('H:i') : null,
                        'notes' => $attendance->notes,
                    ],
                ]);
            } else {
            return response()->json([
                'status' => 'error',
                    'message' => 'Attendance already recorded with both time in and time out for today',
            ], 400);
            }
        }

        // Create new attendance record with time_in
        $attendance = Attendance::create([
            'student_id' => $student->id,
            'class_id' => $qrSession->class_id,
            'date' => $today,
            'status' => 'present',
            'time_in' => $currentTime,
            'day_of_week' => $currentTime->format('l'),
            'notes' => 'Marked via QR code scan',
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Attendance recorded successfully',
            'attendance' => [
                'id' => $attendance->id,
                'student_id' => $attendance->student_id,
                'class_id' => $attendance->class_id,
                'date' => $attendance->date->format('Y-m-d'),
                'status' => $attendance->status,
                'time_in' => $attendance->time_in ? $attendance->time_in->format('H:i') : null,
                'time_out' => $attendance->time_out ? $attendance->time_out->format('H:i') : null,
                'notes' => $attendance->notes,
            ],
        ]);
    }

    /**
     * Get active sessions for a teacher
     */
    public function getActiveSessions(Request $request)
    {
        $user = $request->user();
        
        if ($user->role !== 'teacher') {
            return response()->json([
                'status' => 'error',
                'message' => 'Only teachers can view their sessions',
            ], 403);
        }

        $sessions = QrSession::where('teacher_id', $user->id)
                            ->where('is_active', true)
                            ->where('expires_at', '>', now())
                            ->with('schoolClass')
                            ->get();

        return response()->json([
            'status' => 'success',
            'sessions' => $sessions,
        ]);
    }

    /**
     * Stop a QR session
     */
    public function stopSession(Request $request, $sessionId)
    {
        $user = $request->user();
        
        $qrSession = QrSession::where('session_id', $sessionId)
                             ->where('teacher_id', $user->id)
                             ->first();

        if (!$qrSession) {
            return response()->json([
                'status' => 'error',
                'message' => 'Session not found',
            ], 404);
        }

        $qrSession->expire();

        return response()->json([
            'status' => 'success',
            'message' => 'Session stopped successfully',
        ]);
    }

    /**
     * Generate QR code image
     */
    private function generateQRCodeImage($data, $sessionId)
    {
        // Create a simple QR code using Google Charts API (fallback method)
        $size = '300x300';
        $qrUrl = "https://api.qrserver.com/v1/create-qr-code/?size={$size}&data=" . urlencode($data);
        
        // Get the QR code image
        $imageContent = @file_get_contents($qrUrl);
        
        if ($imageContent === false) {
            // Fallback: create a simple text-based QR representation
            $imageContent = $this->createFallbackQRImage($data);
        }
        
        // Save the image
        $filename = "qr_codes/session_{$sessionId}.png";
        Storage::disk('public')->put($filename, $imageContent);
        
        // Generate absolute URL
        $storageUrl = Storage::url($filename);
        if (!str_starts_with($storageUrl, 'http')) {
            $storageUrl = url($storageUrl);
        }
        
        return [
            'path' => $filename,
            'url' => $storageUrl,
        ];
    }

    /**
     * Create a fallback QR image if external service fails
     */
    private function createFallbackQRImage($data)
    {
        // Create a simple 300x300 PNG with QR text
        $width = 300;
        $height = 300;
        $image = imagecreate($width, $height);
        
        // Colors
        $white = imagecolorallocate($image, 255, 255, 255);
        $black = imagecolorallocate($image, 0, 0, 0);
        $blue = imagecolorallocate($image, 30, 58, 138);
        
        // Fill background
        imagefill($image, 0, 0, $white);
        
        // Add border
        imagerectangle($image, 10, 10, $width-10, $height-10, $black);
        
        // Add title
        $font = 5; // Built-in font
        $title = "QR CODE";
        $titleWidth = imagefontwidth($font) * strlen($title);
        $titleX = ($width - $titleWidth) / 2;
        imagestring($image, $font, $titleX, 30, $title, $blue);
        
        // Add session info
        $sessionInfo = "Session ID: " . substr(json_decode($data)->sessionId, 0, 8) . "...";
        $infoWidth = imagefontwidth(3) * strlen($sessionInfo);
        $infoX = ($width - $infoWidth) / 2;
        imagestring($image, 3, $infoX, 80, $sessionInfo, $black);
        
        // Add instruction
        $instruction = "Scan this code to mark attendance";
        $instrWidth = imagefontwidth(2) * strlen($instruction);
        $instrX = ($width - $instrWidth) / 2;
        imagestring($image, 2, $instrX, 250, $instruction, $black);
        
        // Create a simple grid pattern to simulate QR code
        for ($x = 50; $x < 250; $x += 10) {
            for ($y = 120; $y < 230; $y += 10) {
                if (rand(0, 1)) {
                    imagefilledrectangle($image, $x, $y, $x + 8, $y + 8, $black);
                }
            }
        }
        
        // Convert to PNG
        ob_start();
        imagepng($image);
        $imageContent = ob_get_contents();
        ob_end_clean();
        imagedestroy($image);
        
        return $imageContent;
    }

    /**
     * Download QR code image
     */
    public function downloadQR(Request $request, $session)
    {
        $qrSession = QrSession::where('session_id', $session)
                             ->where('teacher_id', $request->user()->id)
                             ->first();

        if (!$qrSession) {
            return response()->json([
                'status' => 'error',
                'message' => 'QR session not found',
            ], 404);
        }

        $filename = "qr_codes/session_{$qrSession->session_id}.png";
        
        if (!Storage::disk('public')->exists($filename)) {
            return response()->json([
                'status' => 'error',
                'message' => 'QR code image not found',
            ], 404);
        }

        $file = Storage::disk('public')->get($filename);
        $downloadName = "attendance_qr_" . date('Y-m-d_H-i-s') . ".png";

        return response($file, 200)
            ->header('Content-Type', 'image/png')
            ->header('Content-Disposition', "attachment; filename=\"{$downloadName}\"");
    }
}
