<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SubjectEnrollment extends Model
{
    use HasFactory;

    protected $fillable = [
        'subject_id',
        'student_id',
        'enrolled_at',
    ];

    protected $casts = [
        'enrolled_at' => 'datetime',
    ];

    /**
     * Get the subject for this enrollment
     */
    public function subject()
    {
        return $this->belongsTo(Subject::class);
    }

    /**
     * Get the student for this enrollment
     */
    public function student()
    {
        return $this->belongsTo(Student::class);
    }
}
