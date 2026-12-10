const GREEK_NAMES = {
    α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', ε: 'epsilon', ζ: 'zeta',
    η: 'eta', θ: 'theta', ι: 'iota', κ: 'kappa', λ: 'lambda', μ: 'mu',
    ν: 'nu', ξ: 'xi', ο: 'omicron', π: 'pi', ρ: 'rho', σ: 'sigma',
    τ: 'tau', υ: 'upsilon', φ: 'phi', χ: 'chi', ψ: 'psi', ω: 'omega',
};

const SUPERSCRIPT_DIGITS = { '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };

export function normalize(text) {
    return text
        .replace(/[¹²³⁴⁵⁶⁷⁸⁹]/g, (digit) => SUPERSCRIPT_DIGITS[digit])
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();
}

function describe([id, name, bayer, flamsteed, con, ra, dec, mag], constellations) {
    const constellation = con ? constellations[con] : null;
    const bayerLabel = bayer && `${bayer} ${con}`;
    const flamsteedLabel = flamsteed && `${flamsteed} ${con}`;
    const label = name ?? bayerLabel ?? flamsteedLabel ?? id;

    const keys = [name, id, constellation];

    if (bayer) {
        const letter = GREEK_NAMES[bayer[0]];
        const index = bayer.slice(1);

        keys.push(bayerLabel, `${letter}${index} ${con}`, `${letter}${index} ${constellation}`);
    }

    if (flamsteed) {
        keys.push(flamsteedLabel, `${flamsteed} ${constellation}`);
    }

    return {
        id,
        label,
        designations: [bayerLabel, flamsteedLabel, id].filter((value) => value && value !== label),
        constellation,
        raDeg: ra,
        decDeg: dec,
        magnitude: mag,
        nameKey: name ? normalize(name) : '',
        haystack: `|${keys.filter(Boolean).map(normalize).join('|')}`,
    };
}

export function prepareCatalog(raw) {
    return raw.stars.map((row) => describe(row, raw.constellations));
}

/**
 * Stars are stored brightest first, so within each match tier the order is by magnitude.
 */
export function searchStars(stars, query, limit = 8) {
    const needle = normalize(query);

    if (needle === '') {
        return [];
    }

    const tiers = [[], [], []];

    for (const star of stars) {
        if (star.nameKey.startsWith(needle)) {
            tiers[0].push(star);
        } else if (star.haystack.includes(`|${needle}`)) {
            tiers[1].push(star);
        } else if (star.haystack.includes(` ${needle}`)) {
            tiers[2].push(star);
        }

        if (tiers[0].length >= limit) {
            break;
        }
    }

    return tiers.flat().slice(0, limit);
}
