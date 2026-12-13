<?php

use App\Http\Middleware\SetLocale;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Route;

Route::view('/', 'welcome')->name('welcome');

Route::get('/locale/{locale}', function (string $locale) {
    abort_unless(in_array($locale, SetLocale::LOCALES, true), 404);

    return back(fallback: route('welcome'))->cookie('locale', $locale, 60 * 24 * 365);
})->whereIn('locale', SetLocale::LOCALES)->name('locale');

Route::get('/compass', function () {
    $manifestPath = public_path('catalog/manifest.json');
    $manifest = File::exists($manifestPath) ? File::json($manifestPath) : null;

    return view('home', [
        'catalogUrl' => $manifest ? asset('catalog/'.$manifest['stars']) : null,
    ]);
})->name('compass');
