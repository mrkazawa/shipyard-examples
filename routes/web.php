<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => view('welcome'));

// One real query on the default connection: Laravel reads the DB_* variables
// Shipyard injects. If the database can't be reached, this answers 500.
Route::get('/db', fn () => ['ok' => true, 'version' => DB::selectOne('select version() as v')->v]);
