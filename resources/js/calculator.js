const J2000_EPOCH_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
const MS_PER_DAY = 86_400_000;

const RADIANS_PER_DEGREE = Math.PI / 180;
const DEGREES_PER_RADIAN = 180 / Math.PI;

const toRadians = (degrees) => degrees * RADIANS_PER_DEGREE;
const toDegrees = (radians) => radians * DEGREES_PER_RADIAN;

/**
 * Geometric altitude and azimuth of a fixed J2000 position.
 * Longitude is positive east; azimuth is measured from north toward east.
 */
export function horizontalCoordinates({ raDeg, decDeg, latitudeDeg, longitudeDeg, date }) {
    const days = (date.getTime() - J2000_EPOCH_MS) / MS_PER_DAY;
    const localSiderealDeg = (280.46061837 + 360.98564736629 * days + longitudeDeg) % 360;
    const hourAngle = toRadians(localSiderealDeg - raDeg);

    const latitude = toRadians(latitudeDeg);
    const declination = toRadians(decDeg);

    const east = -Math.cos(declination) * Math.sin(hourAngle);
    const north =
        Math.cos(latitude) * Math.sin(declination) -
        Math.sin(latitude) * Math.cos(declination) * Math.cos(hourAngle);
    const up =
        Math.sin(latitude) * Math.sin(declination) +
        Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle);

    return {
        altitude: toDegrees(Math.asin(Math.max(-1, Math.min(1, up)))),
        azimuth: (toDegrees(Math.atan2(east, north)) + 360) % 360,
    };
}

const COMPASS_POINTS = [
    'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
];

export function compassPoint(azimuth) {
    return COMPASS_POINTS[Math.round(azimuth / 22.5) % 16];
}
