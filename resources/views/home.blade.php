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
    <script id="messages" type="application/json">@json(__('ui.js'))</script>
    <main
        id="app"
        data-catalog-url="{{ $catalogUrl }}"
        class="mx-auto flex w-full max-w-md flex-col gap-4 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]"
    >
        <header class="flex items-center justify-between gap-3">
            <div>
                <h1 class="text-xl font-semibold tracking-tight">{{ __('ui.compass.title') }}</h1>
                <p class="text-sm text-muted">{{ __('ui.compass.subtitle') }}</p>
            </div>
            <div class="flex shrink-0 items-center gap-2">
                @include('partials.language-switcher')
                <button
                    id="night-toggle"
                    type="button"
                    aria-pressed="false"
                    class="rounded-full border border-line px-3 py-2 text-xs font-medium text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                >
                    {{ __('ui.compass.night') }}
                </button>
            </div>
        </header>

        <section class="rounded-2xl border border-line bg-panel p-4" aria-labelledby="location-heading">
            <div class="flex items-center justify-between gap-3">
                <h2 id="location-heading" class="text-sm font-semibold">{{ __('ui.compass.location_heading') }}</h2>
                <button
                    id="locate"
                    type="button"
                    class="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-sky hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
                >
                    {{ __('ui.compass.locate') }}
                </button>
            </div>
            <p id="location-status" class="mt-2 text-sm text-muted" role="status">
                {{ __('ui.compass.location_status') }}
            </p>
            <div class="mt-3 grid grid-cols-2 gap-3">
                <label class="flex flex-col gap-1 text-xs text-muted">
                    {{ __('ui.compass.latitude') }}
                    <input id="latitude" type="number" inputmode="decimal" step="any" min="-90" max="90" placeholder="40.015"
                        class="rounded-xl border border-line bg-sky px-3 py-3 text-base text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none">
                </label>
                <label class="flex flex-col gap-1 text-xs text-muted">
                    {{ __('ui.compass.longitude') }}
                    <input id="longitude" type="number" inputmode="decimal" step="any" min="-180" max="180" placeholder="-105.2705"
                        class="rounded-xl border border-line bg-sky px-3 py-3 text-base text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none">
                </label>
            </div>
        </section>

        <section class="rounded-2xl border border-line bg-panel p-4" aria-labelledby="star-heading">
            <h2 id="star-heading" class="text-sm font-semibold">{{ __('ui.compass.star_heading') }}</h2>
            @if (app()->getLocale() === 'es')
                <p class="mt-2 text-sm text-muted">{{ __('ui.compass.english_names') }}</p>
            @endif
            <div class="relative mt-3">
                <input
                    id="star-search"
                    type="search"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded="false"
                    aria-controls="star-results"
                    autocomplete="off"
                    spellcheck="false"
                    placeholder="{{ __('ui.compass.star_placeholder') }}"
                    disabled
                    class="w-full rounded-xl border border-line bg-sky px-4 py-3 text-base text-ink placeholder:text-muted/70 focus:border-accent focus:outline-none disabled:opacity-60"
                >
                <ul
                    id="star-results"
                    role="listbox"
                    hidden
                    class="absolute inset-x-0 top-full z-10 mt-2 max-h-80 overflow-y-auto rounded-xl border border-line bg-panel shadow-2xl shadow-black/60"
                ></ul>
            </div>
            <p id="star-status" class="mt-2 text-sm text-muted" role="status">{{ __('ui.compass.star_status') }}</p>
        </section>

        <section class="rounded-2xl border border-line bg-panel p-4" aria-labelledby="time-heading">
            <div class="flex items-center justify-between gap-3">
                <h2 id="time-heading" class="text-sm font-semibold">{{ __('ui.compass.time_heading') }}</h2>
                <button id="now" type="button"
                    class="rounded-full border border-line px-3 py-1.5 text-xs font-medium text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">
                    {{ __('ui.compass.now') }}
                </button>
            </div>
            <input id="observed-at" type="datetime-local" step="60"
                class="mt-3 w-full rounded-xl border border-line bg-sky px-4 py-3 text-base text-ink focus:border-accent focus:outline-none [color-scheme:dark]">
            <p id="time-note" class="mt-2 text-xs text-muted"></p>
        </section>

        <section id="result" class="rounded-2xl border border-line bg-panel p-4" aria-live="polite" aria-labelledby="result-heading">
            <h2 id="result-heading" class="text-sm font-semibold">{{ __('ui.compass.result_heading') }}</h2>
            <p id="result-empty" class="mt-2 text-sm text-muted">{{ __('ui.compass.result_empty') }}</p>

            <div id="result-body" hidden>
                <p id="result-star" class="mt-1 text-sm text-muted"></p>

                <div class="mt-4 grid grid-cols-2 gap-3">
                    <div class="rounded-xl bg-sky p-3">
                        <p class="text-xs text-muted">{{ __('ui.compass.altitude') }}</p>
                        <p class="mt-1 text-3xl font-semibold tabular-nums"><span id="altitude"></span>°</p>
                        <p id="altitude-note" class="mt-1 text-xs text-muted"></p>
                    </div>
                    <div class="rounded-xl bg-sky p-3">
                        <p class="text-xs text-muted">{{ __('ui.compass.azimuth') }}</p>
                        <p class="mt-1 text-3xl font-semibold tabular-nums"><span id="azimuth"></span>°</p>
                        <p id="azimuth-note" class="mt-1 text-xs text-muted"></p>
                    </div>
                </div>

                <p id="horizon-warning" hidden class="mt-3 rounded-xl border border-line px-3 py-2 text-sm">
                    {{ __('ui.compass.horizon_warning') }}
                </p>

                <figure class="mt-4">
                    <svg id="sky-dial" viewBox="-120 -120 240 240" class="mx-auto block w-full max-w-64" role="img" aria-labelledby="sky-dial-caption">
                        <circle r="100" class="fill-sky stroke-line" stroke-width="1.5" />
                        <circle r="66.67" class="fill-none stroke-line" stroke-width="1" stroke-dasharray="3 4" />
                        <circle r="33.33" class="fill-none stroke-line" stroke-width="1" stroke-dasharray="3 4" />
                        <line x1="-100" y1="0" x2="100" y2="0" class="stroke-line" stroke-width="1" />
                        <line x1="0" y1="-100" x2="0" y2="100" class="stroke-line" stroke-width="1" />
                        <g class="fill-muted text-[13px] font-semibold" text-anchor="middle" dominant-baseline="middle">
                            <text x="0" y="-111">N</text>
                            <text x="111" y="0">E</text>
                            <text x="0" y="111">S</text>
                            <text x="-111" y="0">W</text>
                        </g>
                        <line id="dial-needle" x1="0" y1="0" x2="0" y2="-100" class="stroke-accent" stroke-width="2" stroke-linecap="round" />
                        <circle id="dial-star" r="6" class="fill-accent" />
                    </svg>
                    <figcaption id="sky-dial-caption" class="mt-2 text-center text-xs text-muted">
                        {{ __('ui.compass.dial_caption') }}
                    </figcaption>
                </figure>
            </div>
        </section>

        <footer class="px-1 text-xs leading-relaxed text-muted">
            {{ __('ui.compass.footer') }}
        </footer>
    </main>
</body>
</html>
