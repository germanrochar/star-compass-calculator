import { prepareCatalog, searchStars } from './catalog.js';
import { compassPoint, horizontalCoordinates } from './calculator.js';

const LOCATION_KEY = 'star-compass:location';
const NIGHT_KEY = 'star-compass:night';

const $ = (id) => document.getElementById(id);

const messages = JSON.parse($('messages')?.textContent ?? '{}');

function t(key, replace = {}) {
    const value = key.split('.').reduce((current, part) => current?.[part], messages);

    if (typeof value !== 'string') return key;

    return Object.entries(replace).reduce(
        (text, [name, replacement]) => text.replaceAll(`:${name}`, String(replacement)),
        value,
    );
}

function joinList(items) {
    if (items.length < 2) return items[0] ?? '';

    const last = items.at(-1);

    return `${items.slice(0, -1).join(', ')} ${t('list.and')} ${last}`;
}

if ($('app')) {
    const els = {
        app: $('app'),
        nightToggle: $('night-toggle'),
        locate: $('locate'),
        locationStatus: $('location-status'),
        latitude: $('latitude'),
        longitude: $('longitude'),
        search: $('star-search'),
        results: $('star-results'),
        starStatus: $('star-status'),
        observedAt: $('observed-at'),
        now: $('now'),
        timeNote: $('time-note'),
        resultEmpty: $('result-empty'),
        resultBody: $('result-body'),
        resultStar: $('result-star'),
        altitude: $('altitude'),
        altitudeNote: $('altitude-note'),
        azimuth: $('azimuth'),
        azimuthNote: $('azimuth-note'),
        horizonWarning: $('horizon-warning'),
        dialNeedle: $('dial-needle'),
        dialStar: $('dial-star'),
    };

    const state = {
        stars: [],
        matches: [],
        activeIndex: -1,
        selected: null,
        searchHint: '',
        followNow: true,
    };

    function applyNight(enabled) {
        document.documentElement.toggleAttribute('data-night', enabled);
        els.nightToggle.setAttribute('aria-pressed', String(enabled));
        document.querySelector('meta[name="theme-color"]').content = enabled ? '#080000' : '#050814';
    }

    applyNight(localStorage.getItem(NIGHT_KEY) === '1');

    els.nightToggle.addEventListener('click', () => {
        const enabled = !document.documentElement.hasAttribute('data-night');
        localStorage.setItem(NIGHT_KEY, enabled ? '1' : '0');
        applyNight(enabled);
    });

    function readLocation() {
        const latitude = els.latitude.valueAsNumber;
        const longitude = els.longitude.valueAsNumber;

        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
        if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;

        return { latitude, longitude };
    }

    function setLocation(latitude, longitude, message) {
        els.latitude.value = latitude.toFixed(4);
        els.longitude.value = longitude.toFixed(4);
        els.locationStatus.textContent = message;
        localStorage.setItem(LOCATION_KEY, JSON.stringify({ latitude, longitude }));
        update();
    }

    const geolocationErrors = {
        1: t('location.blocked'),
        2: t('location.unavailable'),
        3: t('location.timeout'),
    };

    els.locate.addEventListener('click', () => {
        if (!('geolocation' in navigator) || !window.isSecureContext) {
            els.locationStatus.textContent = t('location.unsupported');
            return;
        }

        els.locate.disabled = true;
        els.locationStatus.textContent = t('location.finding');

        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                els.locate.disabled = false;
                setLocation(coords.latitude, coords.longitude, t('location.using', { distance: formatDistance(coords.accuracy) }));
            },
            (error) => {
                els.locate.disabled = false;
                els.locationStatus.textContent = geolocationErrors[error.code] ?? geolocationErrors[2];
            },
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 },
        );
    });

    function formatDistance(meters) {
        return meters >= 1000 ? `${Math.round(meters / 1000)} km` : `${Math.round(meters)} m`;
    }

    for (const input of [els.latitude, els.longitude]) {
        input.addEventListener('input', () => {
            const location = readLocation();

            if (location) {
                localStorage.setItem(LOCATION_KEY, JSON.stringify(location));
                els.locationStatus.textContent = t('location.entered');
            } else if (els.latitude.value !== '' && els.longitude.value !== '') {
                els.locationStatus.textContent = t('location.invalid');
            }

            update();
        });
    }

    try {
        const saved = JSON.parse(localStorage.getItem(LOCATION_KEY));

        if (Number.isFinite(saved?.latitude) && Number.isFinite(saved?.longitude)) {
            els.latitude.value = saved.latitude.toFixed(4);
            els.longitude.value = saved.longitude.toFixed(4);
            els.locationStatus.textContent = t('location.saved');
        }
    } catch {
        localStorage.removeItem(LOCATION_KEY);
    }

    async function loadCatalog() {
        const url = els.app.dataset.catalogUrl;

        if (!url) {
            els.search.placeholder = t('star.unavailable');
            els.starStatus.textContent = t('star.missing');
            return;
        }

        try {
            const response = await fetch(url);

            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            state.stars = prepareCatalog(await response.json());
            els.search.disabled = false;
            els.search.placeholder = t('star.placeholder');
            state.searchHint = t('star.hint', {
                count: state.stars.length.toLocaleString(document.documentElement.lang),
            });
            els.starStatus.textContent = state.searchHint;
        } catch {
            els.search.placeholder = t('star.unavailable');
            els.starStatus.textContent = t('star.load_error');
        }
    }

    function describeStar(star) {
        const parts = [...star.designations];

        if (star.constellation) parts.push(star.constellation);
        parts.push(t('star.magnitude', { value: star.magnitude.toFixed(2) }));

        return parts.join(' · ');
    }

    function renderResults() {
        els.results.replaceChildren(
            ...state.matches.map((star, index) => {
                const item = document.createElement('li');
                item.id = `star-option-${index}`;
                item.setAttribute('role', 'option');
                item.setAttribute('aria-selected', String(index === state.activeIndex));
                item.className = 'cursor-pointer border-b border-line px-4 py-3 last:border-b-0 aria-selected:bg-sky';

                const label = document.createElement('span');
                label.className = 'block text-base text-ink';
                label.textContent = star.label;

                const detail = document.createElement('span');
                detail.className = 'block text-xs text-muted';
                detail.textContent = describeStar(star);

                item.append(label, detail);
                item.addEventListener('pointerdown', (event) => {
                    event.preventDefault();
                    selectStar(star);
                });

                return item;
            }),
        );

        const open = state.matches.length > 0;
        els.results.hidden = !open;
        els.search.setAttribute('aria-expanded', String(open));

        if (state.activeIndex >= 0) {
            els.search.setAttribute('aria-activedescendant', `star-option-${state.activeIndex}`);
            $(`star-option-${state.activeIndex}`)?.scrollIntoView({ block: 'nearest' });
        } else {
            els.search.removeAttribute('aria-activedescendant');
        }
    }

    function closeResults() {
        state.matches = [];
        state.activeIndex = -1;
        renderResults();
    }

    function selectStar(star) {
        state.selected = star;
        els.search.value = star.label;
        els.starStatus.textContent = describeStar(star);
        closeResults();
        els.search.blur();
        update();
    }

    els.search.addEventListener('input', () => {
        if (state.selected) {
            state.selected = null;
            update();
        }

        state.matches = searchStars(state.stars, els.search.value);
        state.activeIndex = state.matches.length ? 0 : -1;
        renderResults();

        els.starStatus.textContent =
            els.search.value.trim() !== '' && state.matches.length === 0 ? t('star.no_matches') : state.searchHint;
    });

    els.search.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            if (!state.matches.length) return;
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            state.activeIndex = (state.activeIndex + step + state.matches.length) % state.matches.length;
            renderResults();
        } else if (event.key === 'Enter' && state.activeIndex >= 0) {
            event.preventDefault();
            selectStar(state.matches[state.activeIndex]);
        } else if (event.key === 'Escape') {
            closeResults();
        }
    });

    els.search.addEventListener('blur', closeResults);

    const pad = (value) => String(value).padStart(2, '0');

    function toLocalInputValue(date) {
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    }

    function readObservedAt() {
        if (state.followNow) return new Date();
        if (!els.observedAt.value) return null;

        const date = new Date(els.observedAt.value);

        return Number.isNaN(date.getTime()) ? null : date;
    }

    function setNow() {
        state.followNow = true;
        els.observedAt.value = toLocalInputValue(new Date());
        update();
    }

    els.now.addEventListener('click', setNow);

    els.observedAt.addEventListener('input', () => {
        state.followNow = false;
        update();
    });

    setInterval(() => {
        if (state.followNow) setNow();
    }, 15_000);

    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    function describeTime(date) {
        if (!date) return t('time.pick');

        const utc = `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`;
        const prefix = state.followNow ? t('time.following') : '';

        return prefix + t('time.zone', { zone: timeZone, utc });
    }

    const FIST_DEGREES = 10;

    function describeAltitude(altitude) {
        if (altitude < 0) return t('altitude.below');
        if (altitude > 85) return t('altitude.overhead');

        const fists = Math.round(altitude / FIST_DEGREES);

        if (fists === 0) return t('altitude.horizon');
        if (fists === 1) return t('altitude.fists_one');

        return t('altitude.fists_many', { fists });
    }

    function drawDial(altitude, azimuth) {
        const radians = (azimuth * Math.PI) / 180;
        const radius = altitude >= 0 ? ((90 - altitude) / 90) * 100 : 100;

        els.dialNeedle.setAttribute('x2', (Math.sin(radians) * 100).toFixed(2));
        els.dialNeedle.setAttribute('y2', (-Math.cos(radians) * 100).toFixed(2));
        els.dialStar.setAttribute('cx', (Math.sin(radians) * radius).toFixed(2));
        els.dialStar.setAttribute('cy', (-Math.cos(radians) * radius).toFixed(2));
        els.dialStar.classList.toggle('fill-accent', altitude >= 0);
        els.dialStar.classList.toggle('fill-sky', altitude < 0);
        els.dialStar.classList.toggle('stroke-accent', altitude < 0);
        els.dialStar.setAttribute('stroke-width', altitude < 0 ? '2' : '0');
    }

    function update() {
        const location = readLocation();
        const date = readObservedAt();
        const star = state.selected;

        els.timeNote.textContent = describeTime(date);

        if (!location || !date || !star) {
            const missing = [
                !location && t('missing.location'),
                !star && t('missing.star'),
                !date && t('missing.time'),
            ].filter(Boolean);
            els.resultEmpty.textContent = t('result.choose', { items: joinList(missing) });
            els.resultEmpty.hidden = false;
            els.resultBody.hidden = true;
            return;
        }

        const { altitude, azimuth } = horizontalCoordinates({
            raDeg: star.raDeg,
            decDeg: star.decDeg,
            latitudeDeg: location.latitude,
            longitudeDeg: location.longitude,
            date,
        });
        const point = compassPoint(azimuth);

        els.resultStar.textContent = t('result.from', {
            star: star.label,
            latitude: location.latitude.toFixed(2),
            longitude: location.longitude.toFixed(2),
        });
        els.altitude.textContent = altitude.toFixed(1);
        els.altitudeNote.textContent = describeAltitude(altitude);
        els.azimuth.textContent = azimuth.toFixed(1);
        els.azimuthNote.textContent = `${point}, ${t(`compass.${point}`)}`;
        els.horizonWarning.hidden = altitude >= 0;
        drawDial(altitude, azimuth);

        els.resultEmpty.hidden = true;
        els.resultBody.hidden = false;
    }

    els.observedAt.value = toLocalInputValue(new Date());
    update();
    loadCatalog();
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));
}
