<?php

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;

Route::view('/', 'welcome')->name('welcome');

Route::get('/compass', function () {
    $manifestPath = public_path('catalog/manifest.json');
    $manifest = File::exists($manifestPath) ? File::json($manifestPath) : null;

    return view('home', [
        'catalogUrl' => $manifest ? asset('catalog/'.$manifest['stars']) : null,
    ]);
})->name('compass');
