<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * One request to write the notes to a CSV file. The page only adds the row;
 * the background worker does the work (App\Jobs\ExportNotes).
 */
class Export extends Model
{
    public const QUEUED = 'queued';

    public const DONE = 'done';

    public const FAILED = 'failed';

    public const UPDATED_AT = null; // the table has no updated_at

    protected $fillable = ['status', 'file'];

    protected $attributes = ['status' => self::QUEUED];
}
