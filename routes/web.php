<?php

use App\Http\Controllers\ExportController;
use App\Http\Controllers\FileController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\NoteController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

// Each route shows one thing a Shipyard project has; README.md lists them.
// The health check, /up, is Laravel's own (bootstrap/app.php): quick, and no
// database, so a slow query never makes Shipyard restart the app.
//
// A project may hold 20 database connections at once. Laravel opens one per
// request (and one per worker or command) and closes it at the end, so
// nothing stays open between requests.

Route::get('/', HomeController::class);

// One real query on the default connection: Laravel reads the DB_* variables
// Shipyard injects. If the database can't be reached, this answers 500.
Route::get('/db', fn () => ['ok' => true, 'version' => DB::selectOne('select version() as v')->v]);

Route::get('/notes', [NoteController::class, 'index']);
Route::post('/notes', [NoteController::class, 'store']);

// Uploads kept across deploys, on the project's own disk (FileController).
Route::get('/files', [FileController::class, 'index']);
Route::post('/files', [FileController::class, 'store']);
Route::get('/files/{name}', [FileController::class, 'show']);

// The page queues an export; the background worker writes it (App\Jobs\ExportNotes).
Route::get('/exports', [ExportController::class, 'index']);
Route::post('/exports', [ExportController::class, 'store']);
