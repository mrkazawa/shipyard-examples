<?php

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Stringable;

// Laravel keeps its own timetable here. On Shipyard add ONE scheduled task,
// `php artisan schedule:run`, every minute (`* * * * *`): each minute it
// starts whatever below is due. A new entry here needs no new task there.
//
// A scheduled command's output is thrown away unless asked for, so it is
// logged: the line then shows in the Logs tab.
Schedule::command('exports:prune')
    ->dailyAt('02:00')
    ->timezone('Asia/Jakarta')
    ->thenWithOutput(fn (Stringable $output) => Log::info($output->trim()));
