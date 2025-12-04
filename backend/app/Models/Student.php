<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Student extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'student_number',
        'email',
        'date_of_birth',
        'class_id',
        'user_id',
    ];

    protected $casts = [
        'date_of_birth' => 'date',
    ];

    /**
     * Set the student number attribute.
     * Ensures student_number is never null by providing a fallback.
     */
    public function setStudentNumberAttribute($value)
    {
        // If value is null or empty, generate a fallback
        if (empty($value)) {
            $this->attributes['student_number'] = 'STU' . str_pad($this->id ?? rand(1000, 9999), 4, '0', STR_PAD_LEFT);
        } else {
            $this->attributes['student_number'] = $value;
        }
    }

    /**
     * Get the class that owns the student (primary class).
     */
    public function schoolClass()
    {
        return $this->belongsTo(SchoolClass::class, 'class_id');
    }

    /**
     * Get all classes that the student is enrolled in.
     */
    public function enrolledClasses()
    {
        return $this->belongsToMany(SchoolClass::class, 'student_class_enrollments', 'student_id', 'class_id')
                    ->withPivot(['enrolled_at', 'is_active', 'notes'])
                    ->withTimestamps()
                    ->wherePivot('is_active', true);
    }

    /**
     * Get all class enrollments (including inactive).
     */
    public function classEnrollments()
    {
        return $this->hasMany(StudentClassEnrollment::class);
    }

    /**
     * Get the attendance records for the student.
     */
    public function attendances()
    {
        return $this->hasMany(Attendance::class, 'student_id');
    }

    /**
     * Get the subjects enrolled by the student.
     */
    public function subjects()
    {
        return $this->belongsToMany(Subject::class, 'subject_enrollments', 'student_id', 'subject_id')
                    ->withTimestamps()
                    ->withPivot('enrolled_at');
    }

    /**
     * Get the user record for this student.
     */
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
