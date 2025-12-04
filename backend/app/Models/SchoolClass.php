<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class SchoolClass extends Model
{
    use HasFactory;

    protected $fillable = [
        'class_name',
        'subject',
        'description',
        'teacher_id',
        'schedule',
        'room_number',
        'duration_minutes',
        'is_active',
    ];

    protected $casts = [
        'schedule' => 'array',
        'is_active' => 'boolean',
    ];

    /**
     * Get the teacher that owns the class.
     */
    public function teacher()
    {
        return $this->belongsTo(User::class, 'teacher_id');
    }

    /**
     * Get the students for the class (primary assignment).
     */
    public function students()
    {
        return $this->hasMany(Student::class, 'class_id');
    }

    /**
     * Get all students enrolled in this class (including multiple enrollments).
     */
    public function enrolledStudents()
    {
        return $this->belongsToMany(Student::class, 'student_class_enrollments', 'class_id', 'student_id')
                    ->withPivot(['enrolled_at', 'is_active', 'notes'])
                    ->withTimestamps()
                    ->wherePivot('is_active', true);
    }

    /**
     * Get all student enrollments (including inactive).
     */
    public function studentEnrollments()
    {
        return $this->hasMany(StudentClassEnrollment::class, 'class_id');
    }

    /**
     * Get the attendance records for the class.
     */
    public function attendances()
    {
        return $this->hasMany(Attendance::class, 'class_id');
    }

    /**
     * Get the students count for this class
     */
    public function getStudentsCountAttribute()
    {
        return $this->students()->count();
    }

    /**
     * Check if class is scheduled for a specific day
     */
    public function isScheduledFor($day)
    {
        if (!$this->schedule) {
            return false;
        }

        return collect($this->schedule)->contains('day', $day);
    }

    /**
     * Get schedule for a specific day
     */
    public function getScheduleForDay($day)
    {
        if (!$this->schedule) {
            return null;
        }

        return collect($this->schedule)->firstWhere('day', $day);
    }

    /**
     * Get formatted schedule string
     */
    public function getFormattedScheduleAttribute()
    {
        if (!$this->schedule) {
            return 'No schedule set';
        }

        return collect($this->schedule)->map(function ($schedule) {
            return "{$schedule['day']}: {$schedule['time_start']} - {$schedule['time_end']}";
        })->join(', ');
    }

    /**
     * Scope for active classes
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
