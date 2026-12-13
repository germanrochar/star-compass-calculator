<nav aria-label="{{ __('ui.language_label') }}" class="flex rounded-full border border-line bg-sky/70 p-0.5 text-xs font-medium backdrop-blur-sm">
    @foreach (['en' => 'EN', 'es' => 'ES'] as $locale => $label)
        <a
            href="{{ route('locale', $locale) }}"
            hreflang="{{ $locale }}"
            lang="{{ $locale }}"
            @if (app()->getLocale() === $locale) aria-current="true" @endif
            class="rounded-full px-2.5 py-1.5 focus-visible:outline-2 focus-visible:outline-accent {{ app()->getLocale() === $locale ? 'bg-accent text-sky' : 'text-muted hover:text-ink' }}"
        >{{ $label }}</a>
    @endforeach
</nav>
