<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\SchoolClass;
use App\Models\Student;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class ReportController extends Controller
{
    /**
     * Get attendance summary for a class and date range
     */
    public function getAttendanceSummary(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:school_classes,id',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
        ]);

        $user = $request->user();
        $schoolClass = SchoolClass::findOrFail($request->class_id);
        
        // Check if user has permission to view this class's reports
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $startDate = Carbon::parse($request->start_date);
        $endDate = Carbon::parse($request->end_date);

        // Get students in the class
        $students = Student::where('class_id', $request->class_id)->get();

        // Get attendance records for the date range
        $attendanceRecords = Attendance::where('class_id', $request->class_id)
            ->whereBetween('date', [$startDate, $endDate])
            ->with('student')
            ->get()
            ->groupBy('student_id');

        $summary = $students->map(function ($student) use ($attendanceRecords, $startDate, $endDate) {
            $studentAttendance = $attendanceRecords->get($student->id, collect());
            
            $totalDays = $startDate->diffInDays($endDate) + 1;
            $presentCount = $studentAttendance->where('status', 'present')->count();
            $absentCount = $studentAttendance->where('status', 'absent')->count();
            $lateCount = $studentAttendance->where('status', 'late')->count();
            $recordedDays = $studentAttendance->count();
            
            // Calculate attendance percentage
            $attendancePercentage = $recordedDays > 0 ? 
                round(($presentCount + $lateCount) / $recordedDays * 100, 2) : 0;

            return [
                'student_id' => $student->id,
                'student_name' => $student->name,
                'student_number' => $student->student_number,
                'total_days' => $totalDays,
                'recorded_days' => $recordedDays,
                'present_count' => $presentCount,
                'absent_count' => $absentCount,
                'late_count' => $lateCount,
                'attendance_percentage' => $attendancePercentage,
                'attendance_records' => $studentAttendance->values(),
            ];
        });

        // Class summary
        $classSummary = [
            'total_students' => $students->count(),
            'average_attendance' => $summary->avg('attendance_percentage'),
            'total_present' => $summary->sum('present_count'),
            'total_absent' => $summary->sum('absent_count'),
            'total_late' => $summary->sum('late_count'),
        ];

        return response()->json([
            'status' => 'success',
            'data' => [
                'class' => $schoolClass,
                'date_range' => [
                    'start_date' => $startDate->format('Y-m-d'),
                    'end_date' => $endDate->format('Y-m-d'),
                ],
                'class_summary' => $classSummary,
                'student_summaries' => $summary,
            ],
        ]);
    }

    /**
     * Get monthly attendance report
     */
    public function getMonthlyReport(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:school_classes,id',
            'year' => 'required|integer|min:2020|max:2030',
            'month' => 'required|integer|min:1|max:12',
        ]);

        $user = $request->user();
        $schoolClass = SchoolClass::findOrFail($request->class_id);
        
        // Check if user has permission to view this class's reports
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $startDate = Carbon::createFromDate($request->year, $request->month, 1);
        $endDate = $startDate->copy()->endOfMonth();

        // Use the existing summary method
        $summaryRequest = new Request([
            'class_id' => $request->class_id,
            'start_date' => $startDate->format('Y-m-d'),
            'end_date' => $endDate->format('Y-m-d'),
        ]);
        $summaryRequest->setUserResolver($request->getUserResolver());

        return $this->getAttendanceSummary($summaryRequest);
    }

    /**
     * Get daily attendance statistics
     */
    public function getDailyStats(Request $request)
    {
        $request->validate([
            'date' => 'required|date',
            'class_id' => 'nullable|exists:school_classes,id',
        ]);

        $user = $request->user();
        $date = $request->date;
        
        $query = Attendance::whereDate('date', $date)
            ->with(['student', 'schoolClass']);

        // Filter by class if provided
        if ($request->class_id) {
            $schoolClass = SchoolClass::findOrFail($request->class_id);
            
            // Check if user has permission to view this class's attendance
            if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized',
                ], 403);
            }
            
            $query->where('class_id', $request->class_id);
        } else {
            // If no class specified, filter by user's classes for teachers
            if ($user->role === 'teacher') {
                $userClassIds = $user->classes()->pluck('id');
                $query->whereIn('class_id', $userClassIds);
            }
        }

        $attendanceRecords = $query->get();

        $stats = [
            'date' => $date,
            'total_records' => $attendanceRecords->count(),
            'present_count' => $attendanceRecords->where('status', 'present')->count(),
            'absent_count' => $attendanceRecords->where('status', 'absent')->count(),
            'late_count' => $attendanceRecords->where('status', 'late')->count(),
            'attendance_rate' => $attendanceRecords->count() > 0 ? 
                round(($attendanceRecords->where('status', 'present')->count() + 
                       $attendanceRecords->where('status', 'late')->count()) / 
                       $attendanceRecords->count() * 100, 2) : 0,
            'by_class' => $attendanceRecords->groupBy('class_id')->map(function ($classAttendance) {
                $schoolClass = $classAttendance->first()->schoolClass;
                return [
                    'class_id' => $schoolClass->id,
                    'class_name' => $schoolClass->class_name,
                    'subject' => $schoolClass->subject,
                    'total_records' => $classAttendance->count(),
                    'present_count' => $classAttendance->where('status', 'present')->count(),
                    'absent_count' => $classAttendance->where('status', 'absent')->count(),
                    'late_count' => $classAttendance->where('status', 'late')->count(),
                ];
            })->values(),
        ];

        return response()->json([
            'status' => 'success',
            'data' => $stats,
        ]);
    }

    /**
     * Export attendance data for external processing
     */
    public function exportData(Request $request)
    {
        $request->validate([
            'class_id' => 'required|exists:school_classes,id',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'format' => 'required|in:csv,json',
        ]);

        $user = $request->user();
        $schoolClass = SchoolClass::with('teacher')->findOrFail($request->class_id);
        
        // Check if user has permission to export this class's data
        if ($user->role === 'teacher' && $schoolClass->teacher_id !== $user->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $startDate = Carbon::parse($request->start_date);
        $endDate = Carbon::parse($request->end_date);

        // Get attendance data with relationships
        $attendanceData = Attendance::where('class_id', $request->class_id)
            ->whereBetween('date', [$startDate, $endDate])
            ->with(['student', 'schoolClass'])
            ->orderBy('date')
            ->orderBy('student_id')
            ->get();

        $exportData = $attendanceData->map(function ($attendance) {
            return [
                'date' => $attendance->date->format('Y-m-d'),
                'class_name' => $attendance->schoolClass->class_name,
                'subject' => $attendance->schoolClass->subject,
                'teacher_name' => $attendance->schoolClass->teacher->name,
                'student_name' => $attendance->student->name,
                'student_number' => $attendance->student->student_number,
                'student_email' => $attendance->student->email,
                'status' => $attendance->status,
                'notes' => $attendance->notes,
                'recorded_at' => $attendance->created_at->format('Y-m-d H:i:s'),
            ];
        });

        if ($request->format === 'csv') {
            $filename = sprintf(
                '%s_%s_to_%s_attendance.csv',
                str_replace(' ', '_', strtolower($schoolClass->class_name)),
                $startDate->format('Y-m-d'),
                $endDate->format('Y-m-d')
            );

            $headers = [
                'Content-Type' => 'text/csv',
                'Content-Disposition' => "attachment; filename=\"$filename\"",
            ];

            $csvData = $exportData->map(function ($row) {
                return implode(',', array_map(function ($value) {
                    return '"' . str_replace('"', '""', $value ?? '') . '"';
                }, $row));
            });

            $csvContent = implode(',', array_keys($exportData->first() ?? [])) . "\n" . 
                         $csvData->implode("\n");

            return response($csvContent, 200, $headers);
        }

        // JSON format
        return response()->json([
            'status' => 'success',
            'data' => [
                'export_info' => [
                    'class' => $schoolClass,
                    'date_range' => [
                        'start_date' => $startDate->format('Y-m-d'),
                        'end_date' => $endDate->format('Y-m-d'),
                    ],
                    'exported_at' => now()->format('Y-m-d H:i:s'),
                    'total_records' => $exportData->count(),
                ],
                'attendance_records' => $exportData,
            ],
        ]);
    }

    /**
     * Get dashboard statistics for admin
     */
    public function getDashboardStats(Request $request)
    {
        $user = $request->user();
        
        // Only admins can view dashboard stats
        if ($user->role !== 'admin') {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized',
            ], 403);
        }

        $today = Carbon::today();

        // Get total counts
        $totalStudents = \App\Models\Student::count();
        $totalTeachers = \App\Models\User::where('role', 'teacher')->count();
        $totalClasses = \App\Models\SchoolClass::count();

        // Get today's attendance
        $todayAttendance = Attendance::whereDate('date', $today)->get();
        $todayPresent = $todayAttendance->where('status', 'present')->count();
        $todayLate = $todayAttendance->where('status', 'late')->count();
        $todayAbsent = $todayAttendance->where('status', 'absent')->count();

        // Calculate attendance rate
        $totalTodayRecords = $todayAttendance->count();
        $attendanceRate = $totalTodayRecords > 0 ? 
            round(($todayPresent + $todayLate) / $totalTodayRecords * 100, 2) : 0;

        // Get monthly trend (compare with last month)
        $lastMonth = Carbon::today()->subMonth();
        $lastMonthAttendance = Attendance::whereBetween('date', [
            $lastMonth->startOfMonth(),
            $lastMonth->endOfMonth()
        ])->get();
        
        $lastMonthTotal = $lastMonthAttendance->count();
        $lastMonthPresent = $lastMonthAttendance->whereIn('status', ['present', 'late'])->count();
        $lastMonthRate = $lastMonthTotal > 0 ? ($lastMonthPresent / $lastMonthTotal * 100) : 0;
        
        $monthlyTrend = $lastMonthRate > 0 ? round($attendanceRate - $lastMonthRate, 2) : 0;

        $stats = [
            'totalStudents' => $totalStudents,
            'totalTeachers' => $totalTeachers,
            'totalClasses' => $totalClasses,
            'todayPresent' => $todayPresent,
            'todayLate' => $todayLate,
            'todayAbsent' => $todayAbsent,
            'attendanceRate' => $attendanceRate,
            'monthlyTrend' => $monthlyTrend,
            'studentTrend' => 5.2, // You can calculate this based on your needs
            'teacherTrend' => 1.8,
            'classTrend' => 3.1,
        ];

        return response()->json([
            'status' => 'success',
            'data' => $stats,
        ]);
    }

    /**
     * Enhanced export with Excel, CSV and PDF support
     */
    public function exportAdvanced(Request $request)
    {
        $request->validate([
            'type' => 'required|in:excel,csv,pdf',
            'data_type' => 'required|in:attendance,students,classes,subjects',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date',
            'class_id' => 'nullable|exists:school_classes,id',
            'subject_id' => 'nullable|exists:subjects,id',
        ]);

        $user = $request->user();
        
        try {
            $data = $this->getAdvancedExportData($request, $user);
            $filename = $this->generateFileName($request->data_type, $request->type);
            
            switch ($request->type) {
                case 'excel':
                    return $this->exportToExcel($data, $request->data_type, $filename);
                case 'csv':
                    return $this->exportToCSV($data, $request->data_type, $filename);
                case 'pdf':
                    return $this->exportToPDF($data, $request->data_type, $filename);
                default:
                    return response()->json(['error' => 'Invalid export type'], 400);
            }
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Export failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Import data from CSV/Excel
     */
    public function importData(Request $request)
    {
        $request->validate([
            'file' => 'required|file|mimes:csv,xlsx,xls',
            'data_type' => 'required|in:students,attendance',
        ]);

        $user = $request->user();
        
        if ($user->role !== 'admin' && $user->role !== 'teacher') {
            return response()->json([
                'status' => 'error',
                'message' => 'Unauthorized to import data',
            ], 403);
        }

        try {
            $file = $request->file('file');
            $data = $this->parseImportFile($file);
            $result = $this->processImportData($data, $request->data_type, $user);
            
            return response()->json([
                'status' => 'success',
                'message' => 'Data imported successfully',
                'data' => $result,
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Import failed: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Generate print-friendly report
     */
    public function printReport(Request $request)
    {
        $request->validate([
            'data_type' => 'required|in:attendance,students,classes,subjects',
            'class_id' => 'nullable|exists:school_classes,id',
            'subject_id' => 'nullable|exists:subjects,id',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date',
        ]);

        $user = $request->user();
        $data = $this->getAdvancedExportData($request, $user);
        
        return response()->json([
            'status' => 'success',
            'data' => [
                'title' => ucfirst($request->data_type) . ' Report',
                'generated_at' => now()->format('Y-m-d H:i:s'),
                'generated_by' => $user->name,
                'records' => $data,
                'summary' => $this->generateSummary($data, $request->data_type),
            ],
        ]);
    }

    /**
     * Get advanced export data based on parameters
     */
    private function getAdvancedExportData($request, $user)
    {
        switch ($request->data_type) {
            case 'attendance':
                return $this->getAttendanceExportData($request, $user);
            case 'students':
                return $this->getStudentsExportData($request, $user);
            case 'classes':
                return $this->getClassesExportData($request, $user);
            case 'subjects':
                return $this->getSubjectsExportData($request, $user);
            default:
                throw new \Exception('Invalid data type');
        }
    }

    private function getAttendanceExportData($request, $user)
    {
        $query = Attendance::with(['student', 'schoolClass', 'subject']);
        
        if ($user->role === 'teacher') {
            $userClassIds = $user->classes()->pluck('id');
            $query->whereIn('class_id', $userClassIds);
        }
        
        if ($request->class_id) {
            $query->where('class_id', $request->class_id);
        }
        
        if ($request->subject_id) {
            $query->where('subject_id', $request->subject_id);
        }
        
        if ($request->date_from) {
            $query->whereDate('date', '>=', $request->date_from);
        }
        
        if ($request->date_to) {
            $query->whereDate('date', '<=', $request->date_to);
        }
        
        return $query->orderBy('date', 'desc')->get()->map(function ($attendance) {
            return [
                'Date' => $attendance->date ? $attendance->date->format('Y-m-d') : '',
                'Day' => $attendance->day_of_week ?? '',
                'Student Name' => $attendance->student->name ?? '',
                'Student Number' => $attendance->student->student_number ?? '',
                'Class' => $attendance->schoolClass->class_name ?? '',
                'Subject' => $attendance->subject->subject_name ?? '',
                'Time In' => $attendance->time_in ? $attendance->time_in->format('H:i') : '',
                'Time Out' => $attendance->time_out ? $attendance->time_out->format('H:i') : '',
                'Status' => ucfirst($attendance->status),
                'Notes' => $attendance->notes ?? '',
            ];
        })->toArray();
    }

    private function getStudentsExportData($request, $user)
    {
        $query = Student::with(['schoolClass', 'user']);
        
        if ($user->role === 'teacher') {
            $userClassIds = $user->classes()->pluck('id');
            $query->whereIn('class_id', $userClassIds);
        }
        
        if ($request->class_id) {
            $query->where('class_id', $request->class_id);
        }
        
        return $query->get()->map(function ($student) {
            return [
                'Name' => $student->name,
                'Student Number' => $student->student_number,
                'Email' => $student->email,
                'Class' => $student->schoolClass->class_name ?? 'Unassigned',
                'Department' => $student->user->department ?? '',
                'Section' => $student->user->section ?? '',
                'Year Level' => $student->user->year_level ?? '',
                'Contact Number' => $student->user->contact_number ?? '',
                'Created At' => $student->created_at->format('Y-m-d H:i:s'),
            ];
        })->toArray();
    }

    private function getClassesExportData($request, $user)
    {
        $query = SchoolClass::with(['teacher', 'enrolledStudents']);
        
        if ($user->role === 'teacher') {
            $query->where('teacher_id', $user->id);
        }
        
        return $query->get()->map(function ($class) {
            $schedule = is_array($class->schedule) ? $class->schedule : [];
            $scheduleText = collect($schedule)->map(function($sched) {
                return ($sched['day'] ?? '') . ' ' . ($sched['time_start'] ?? '') . '-' . ($sched['time_end'] ?? '');
            })->implode(', ');
            
            return [
                'Class Name' => $class->class_name,
                'Subject' => $class->subject,
                'Teacher' => $class->teacher->name ?? 'Unassigned',
                'Room Number' => $class->room_number ?? '',
                'Schedule' => $scheduleText,
                'Duration (mins)' => $class->duration_minutes ?? '',
                'Students Count' => $class->enrolledStudents->count(),
                'Status' => $class->is_active ? 'Active' : 'Inactive',
                'Description' => $class->description ?? '',
                'Created At' => $class->created_at->format('Y-m-d H:i:s'),
            ];
        })->toArray();
    }

    private function getSubjectsExportData($request, $user)
    {
        $query = Subject::with(['teacher', 'students']);
        
        if ($user->role === 'teacher') {
            $query->where('teacher_id', $user->id);
        }
        
        return $query->get()->map(function ($subject) {
            $schedule = is_array($subject->schedule) ? $subject->schedule : [];
            $scheduleText = collect($schedule)->map(function($sched) {
                return ($sched['day'] ?? '') . ' ' . ($sched['time_start'] ?? '') . '-' . ($sched['time_end'] ?? '');
            })->implode(', ');
            
            return [
                'Subject Name' => $subject->subject_name,
                'Subject Code' => $subject->subject_code,
                'Teacher' => $subject->teacher->name ?? 'Unassigned',
                'Schedule' => $scheduleText,
                'Students Count' => $subject->students->count(),
                'Description' => $subject->description ?? '',
                'Created At' => $subject->created_at->format('Y-m-d H:i:s'),
            ];
        })->toArray();
    }

    private function generateFileName($dataType, $type)
    {
        return sprintf('%s_report_%s.%s', $dataType, date('Y-m-d_H-i-s'), $type);
    }

    private function exportToCSV($data, $dataType, $filename)
    {
        if (empty($data)) {
            throw new \Exception('No data to export');
        }

        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => "attachment; filename=\"$filename\"",
        ];

        $csvData = collect($data)->map(function ($row) {
            return implode(',', array_map(function ($value) {
                return '"' . str_replace('"', '""', $value ?? '') . '"';
            }, $row));
        });

        $csvContent = implode(',', array_keys($data[0])) . "\n" . $csvData->implode("\n");

        return response($csvContent, 200, $headers);
    }

    private function exportToExcel($data, $dataType, $filename)
    {
        // For now, return CSV format with Excel mime type
        // In production, you would use a library like PhpSpreadsheet
        if (empty($data)) {
            throw new \Exception('No data to export');
        }

        $headers = [
            'Content-Type' => 'application/vnd.ms-excel',
            'Content-Disposition' => "attachment; filename=\"$filename\"",
        ];

        $csvData = collect($data)->map(function ($row) {
            return implode("\t", array_map(function ($value) {
                return str_replace(["\t", "\n", "\r"], ' ', $value ?? '');
            }, $row));
        });

        $content = implode("\t", array_keys($data[0])) . "\n" . $csvData->implode("\n");

        return response($content, 200, $headers);
    }

    private function exportToPDF($data, $dataType, $filename)
    {
        // For now, return JSON structure for PDF generation on frontend
        // In production, you would use a library like DomPDF or TCPDF
        return response()->json([
            'status' => 'success',
            'data' => [
                'title' => ucfirst($dataType) . ' Report',
                'filename' => $filename,
                'generated_at' => now()->format('Y-m-d H:i:s'),
                'records' => $data,
                'summary' => $this->generateSummary($data, $dataType),
            ],
        ]);
    }

    private function parseImportFile($file)
    {
        $extension = $file->getClientOriginalExtension();
        $path = $file->getRealPath();
        
        if ($extension === 'csv') {
            return $this->parseCSV($path);
        }
        
        throw new \Exception('Only CSV files are supported for import currently');
    }

    private function parseCSV($path)
    {
        $data = [];
        $headers = [];
        
        if (($handle = fopen($path, 'r')) !== FALSE) {
            $rowIndex = 0;
            while (($row = fgetcsv($handle, 1000, ',')) !== FALSE) {
                if ($rowIndex === 0) {
                    $headers = $row;
                } else {
                    $data[] = array_combine($headers, $row);
                }
                $rowIndex++;
            }
            fclose($handle);
        }
        
        return $data;
    }

    private function processImportData($data, $dataType, $user)
    {
        switch ($dataType) {
            case 'students':
                return $this->importStudents($data, $user);
            case 'attendance':
                return $this->importAttendance($data, $user);
            default:
                throw new \Exception('Invalid import data type');
        }
    }

    private function importStudents($data, $user)
    {
        $imported = 0;
        $errors = [];
        
        foreach ($data as $index => $row) {
            try {
                Student::create([
                    'name' => $row['Name'] ?? '',
                    'email' => $row['Email'] ?? '',
                    'student_number' => $row['Student Number'] ?? '',
                ]);
                $imported++;
            } catch (\Exception $e) {
                $errors[] = "Row " . ($index + 2) . ": " . $e->getMessage();
            }
        }
        
        return [
            'imported' => $imported,
            'errors' => $errors,
            'total' => count($data),
        ];
    }

    private function importAttendance($data, $user)
    {
        $imported = 0;
        $errors = [];
        
        foreach ($data as $index => $row) {
            try {
                $student = Student::where('student_number', $row['Student Number'])->first();
                $class = SchoolClass::where('class_name', $row['Class'])->first();
                
                if (!$student || !$class) {
                    throw new \Exception('Student or Class not found');
                }
                
                Attendance::create([
                    'student_id' => $student->id,
                    'class_id' => $class->id,
                    'date' => $row['Date'],
                    'status' => strtolower($row['Status']),
                    'notes' => $row['Notes'] ?? '',
                ]);
                $imported++;
            } catch (\Exception $e) {
                $errors[] = "Row " . ($index + 2) . ": " . $e->getMessage();
            }
        }
        
        return [
            'imported' => $imported,
            'errors' => $errors,
            'total' => count($data),
        ];
    }

    private function generateSummary($data, $dataType)
    {
        switch ($dataType) {
            case 'attendance':
                return $this->generateAttendanceSummary($data);
            default:
                return [
                    'total_records' => count($data),
                    'exported_at' => now()->format('Y-m-d H:i:s'),
                ];
        }
    }

    private function generateAttendanceSummary($data)
    {
        $statuses = collect($data)->pluck('Status')->countBy();
        
        return [
            'total_records' => count($data),
            'present' => $statuses['Present'] ?? 0,
            'absent' => $statuses['Absent'] ?? 0,
            'late' => $statuses['Late'] ?? 0,
            'attendance_rate' => count($data) > 0 ? round((($statuses['Present'] ?? 0) / count($data)) * 100, 2) : 0,
        ];
    }
}
