<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Subject extends Model
{
    use HasFactory;

    protected $fillable = [
        'subject_name',
        'subject_code',
        'description',
        'schedule',
        'teacher_id',
        'is_active',
    ];

    protected $casts = [
        'schedule' => 'array',
        'is_active' => 'boolean',
    ];

    /**
     * Get the teacher assigned to this subject
     */
    public function teacher()
    {
        return $this->belongsTo(User::class, 'teacher_id');
    }

    /**
     * Get the students enrolled in this subject
     */
    public function students()
    {
        return $this->belongsToMany(Student::class, 'subject_enrollments', 'subject_id', 'student_id')
                    ->withTimestamps()
                    ->withPivot('enrolled_at');
    }

    /**
     * Get the attendance records for this subject
     */
    public function attendances()
    {
        return $this->hasMany(Attendance::class);
    }

    /**
     * Get enrolled students count
     */
    public function getStudentsCountAttribute()
    {
        return $this->students()->count();
    }

    /**
     * Scope for active subjects
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
