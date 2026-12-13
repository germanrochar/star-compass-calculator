<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#050814">
    <meta name="description" content="{{ __('ui.meta_description') }}">
    <title>{{ config('app.name') }}</title>
    @fonts
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="min-h-dvh bg-sky text-ink antialiased">
    <main class="relative h-dvh w-full overflow-hidden">
        <img
            src="{{ asset('images/welcome-sky.jpg') }}"
            alt=""
            class="absolute inset-0 h-full w-full object-cover object-bottom"
        >

        <div class="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-20">
            @include('partials.language-switcher')
        </div>

        <div class="relative z-10 flex h-full flex-col">
            <div class="flex-1"></div>
            <div class="flex flex-1 flex-col items-center justify-center px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
                <h1 class="text-3xl font-semibold tracking-tight">{{ __('ui.welcome.title') }}</h1>
                <p class="mt-2 max-w-xs text-sm text-muted">{{ __('ui.welcome.subtitle') }}</p>
                <a
                    href="{{ route('compass') }}"
                    class="mt-8 rounded-full bg-accent px-8 py-3 text-base font-semibold text-sky hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                    {{ __('ui.welcome.cta') }}
                </a>
            </div>
        </div>
    </main>
</body>
</html>
