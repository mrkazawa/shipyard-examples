<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Laravel on Shipyard</title>
    </head>
    <body>
        <h1>Laravel on Shipyard</h1>
        <p>Laravel {{ app()->version() }}. The database check is at <a href="/db">/db</a>, uploads kept across deploys at <a href="/files">/files</a>.</p>
    </body>
</html>
