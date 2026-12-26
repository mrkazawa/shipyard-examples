@props(['title'])
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>{{ $title }}</title>
        <style>
            body { font: 16px/1.5 system-ui, sans-serif; max-width: 40rem; margin: 2rem auto; padding: 0 1rem }
            nav a { margin-right: 1rem }
            td, th { text-align: left; padding: .2rem 1rem .2rem 0 }
        </style>
    </head>
    <body>
        <nav><a href="/">Home</a><a href="/notes">Notes</a><a href="/files">Files</a><a href="/exports">Exports</a></nav>
        <h1>{{ $title }}</h1>
        {{ $slot }}
    </body>
</html>
