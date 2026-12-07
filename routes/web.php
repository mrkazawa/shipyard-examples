<?php

use App\Http\Controllers\FileController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/', fn () => view('welcome'));

// One real query on the default connection: Laravel reads the DB_* variables
// Shipyard injects. If the database can't be reached, this answers 500.
Route::get('/db', fn () => ['ok' => true, 'version' => DB::selectOne('select version() as v')->v]);

// Uploads kept across deploys, on the project's own disk (FileController).
Route::get('/files', [FileController::class, 'index']);
Route::post('/files', [FileController::class, 'store']);
Route::get('/files/{name}', [FileController::class, 'show']);
