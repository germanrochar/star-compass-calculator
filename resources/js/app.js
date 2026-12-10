import { prepareCatalog, searchStars } from './catalog.js';
import { compassPoint, horizontalCoordinates } from './calculator.js';

const LOCATION_KEY = 'star-compass:location';
const NIGHT_KEY = 'star-compass:night';

const $ = (id) => document.getElementById(id);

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

/* Night (red light) mode */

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

/* Location */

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

const GEOLOCATION_ERRORS = {
    1: 'Location access is blocked. Type your latitude and longitude instead.',
    2: 'Your location is unavailable right now. Type your latitude and longitude instead.',
    3: 'Finding your location took too long. Try again, or type it instead.',
};

els.locate.addEventListener('click', () => {
    if (!('geolocation' in navigator) || !window.isSecureContext) {
        els.locationStatus.textContent = 'This browser can’t share location here. Type your latitude and longitude.';
        return;
    }

    els.locate.disabled = true;
    els.locationStatus.textContent = 'Finding your location…';

    navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
            els.locate.disabled = false;
            setLocation(coords.latitude, coords.longitude, `Using your location (accurate to about ${formatDistance(coords.accuracy)}).`);
        },
        (error) => {
            els.locate.disabled = false;
            els.locationStatus.textContent = GEOLOCATION_ERRORS[error.code] ?? GEOLOCATION_ERRORS[2];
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
            els.locationStatus.textContent = 'Using the coordinates you entered.';
        } else if (els.latitude.value !== '' && els.longitude.value !== '') {
            els.locationStatus.textContent = 'Latitude must be between -90 and 90, longitude between -180 and 180.';
        }

        update();
    });
}

try {
    const saved = JSON.parse(localStorage.getItem(LOCATION_KEY));

    if (Number.isFinite(saved?.latitude) && Number.isFinite(saved?.longitude)) {
        els.latitude.value = saved.latitude.toFixed(4);
        els.longitude.value = saved.longitude.toFixed(4);
        els.locationStatus.textContent = 'Using your last location. Tap the button to refresh it.';
    }
} catch {
    localStorage.removeItem(LOCATION_KEY);
}

/* Star search */

async function loadCatalog() {
    const url = els.app.dataset.catalogUrl;

    if (!url) {
        els.search.placeholder = 'Star catalog unavailable';
        els.starStatus.textContent = 'The star catalog has not been built. Run php artisan catalog:build.';
        return;
    }

    try {
        const response = await fetch(url);

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        state.stars = prepareCatalog(await response.json());
        els.search.disabled = false;
        els.search.placeholder = 'Search a star, e.g. Vega';
        state.searchHint = `Search ${state.stars.length.toLocaleString()} stars by name, like Vega, or designation, like α Lyr.`;
        els.starStatus.textContent = state.searchHint;
    } catch {
        els.search.placeholder = 'Star catalog unavailable';
        els.starStatus.textContent = 'Couldn’t load the star catalog. Check your connection and reload.';
    }
}

function describeStar(star) {
    const parts = [...star.designations];

    if (star.constellation) parts.push(star.constellation);
    parts.push(`mag ${star.magnitude.toFixed(2)}`);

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
        els.search.value.trim() !== '' && state.matches.length === 0 ? 'No stars match that search.' : state.searchHint;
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

/* Date and time */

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
    if (!date) return 'Pick a date and time.';

    const utc = `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`;
    const mode = state.followNow ? 'Following the current time. ' : '';

    return `${mode}Time zone ${timeZone} · ${utc}`;
}

/* Result */

const FIST_DEGREES = 10;

function describeAltitude(altitude) {
    if (altitude < 0) return 'Below the horizon';
    if (altitude > 85) return 'Almost straight overhead';

    const fists = Math.round(altitude / FIST_DEGREES);

    if (fists === 0) return 'Right at the horizon';

    return `About ${fists} fist${fists === 1 ? '' : 's'} above the horizon`;
}

const COMPASS_WORDS = {
    N: 'north', NNE: 'north-northeast', NE: 'northeast', ENE: 'east-northeast',
    E: 'east', ESE: 'east-southeast', SE: 'southeast', SSE: 'south-southeast',
    S: 'south', SSW: 'south-southwest', SW: 'southwest', WSW: 'west-southwest',
    W: 'west', WNW: 'west-northwest', NW: 'northwest', NNW: 'north-northwest',
};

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
        const missing = [!location && 'a location', !star && 'a star', !date && 'a time'].filter(Boolean);
        els.resultEmpty.textContent = `Choose ${missing.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`;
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

    els.resultStar.textContent = `${star.label} from ${location.latitude.toFixed(2)}°, ${location.longitude.toFixed(2)}°`;
    els.altitude.textContent = altitude.toFixed(1);
    els.altitudeNote.textContent = describeAltitude(altitude);
    els.azimuth.textContent = azimuth.toFixed(1);
    els.azimuthNote.textContent = `${point}, ${COMPASS_WORDS[point]}`;
    els.horizonWarning.hidden = altitude >= 0;
    drawDial(altitude, azimuth);

    els.resultEmpty.hidden = true;
    els.resultBody.hidden = false;
}

/* Start */

els.observedAt.value = toLocalInputValue(new Date());
update();
loadCatalog();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));
}
