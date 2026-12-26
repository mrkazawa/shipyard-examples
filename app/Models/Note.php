<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Note extends Model
{
    public const BODY_LIMIT = 280; // characters; the column's size

    public const UPDATED_AT = null; // a note is never edited: the table has no updated_at

    protected $fillable = ['body'];
}
