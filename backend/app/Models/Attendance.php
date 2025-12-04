<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Attendance extends Model
{
    use HasFactory;

    protected $fillable = [
        'student_id',
        'class_id',
        'subject_id',
        'date',
        'status',
        'notes',
        'time_in',
        'time_out',
        'day_of_week',
    ];

    protected $casts = [
        'date' => 'date',
        'time_in' => 'datetime',
        'time_out' => 'datetime',
    ];
    
    /**
     * Get the formatted time_in attribute.
     */
    public function getFormattedTimeInAttribute()
    {
        return $this->time_in ? $this->time_in->format('H:i') : null;
    }
    
    /**
     * Get the formatted time_out attribute.
     */
    public function getFormattedTimeOutAttribute()
    {
        return $this->time_out ? $this->time_out->format('H:i') : null;
    }

    /**
     * Get the student that owns the attendance record.
     */
    public function student()
    {
        return $this->belongsTo(Student::class, 'student_id');
    }

    /**
     * Get the class that owns the attendance record.
     */
    public function schoolClass()
    {
        return $this->belongsTo(SchoolClass::class, 'class_id');
    }

    /**
     * Get the subject for this attendance record.
     */
    public function subject()
    {
        return $this->belongsTo(Subject::class, 'subject_id');
    }
}
