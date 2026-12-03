import {geoAlbers, geoPath} from 'd3-geo';

// Carte des répondants par département ou par région (#map), colorée
// d'après les valeurs du tableau #map-table (palette colorbrewer "Blues").

const BUCKETS = 9;
const SVG_NS = 'http://www.w3.org/2000/svg';

const MAP_TYPES = {
    region: {
        file: '/geofla/regions_2016.geojson',
        keyCode: 'code',
        keyName: 'nom',
    },
    departement: {
        file: '/geofla/departement.json',
        keyCode: 'CODE_DEPT',
        keyName: 'NOM_DEPT',
    },
};

const getValues = (table) => {
    const values = {};
    table.querySelectorAll('tr').forEach((row) => {
        const cells = row.querySelectorAll('td');
        if (cells.length === 0) {
            return;
        }

        const code = cells[0].textContent;
        if (code.length === 0) {
            return;
        }

        values[code] = cells[cells.length - 1].textContent.replace(/\s/g, '');
    });

    return values;
};

// Répartit les valeurs en BUCKETS classes de même largeur entre le min et le max
// (équivalent de d3.scale.quantize), nommées "q<n>-9" comme dans colorbrewer.
const quantize = (min, max) => (value) => {
    const index = max === min ? 0 : Math.floor(BUCKETS * (value - min) / (max - min));

    return `q${Math.max(0, Math.min(BUCKETS - 1, index))}-${BUCKETS}`;
};

const createGroup = (parent, id) => {
    const group = document.createElementNS(SVG_NS, 'g');
    group.id = id;
    parent.append(group);

    return group;
};

const init = async () => {
    const svg = document.querySelector('#map svg');
    const table = document.getElementById('map-table');
    if (!svg || !table) {
        return;
    }

    const typeInfos = MAP_TYPES[table.dataset.mapType];
    if (!typeInfos) {
        throw new Error('unknown map type');
    }

    const tooltip = document.createElement('div');
    tooltip.className = 'tooltip';
    tooltip.style.visibility = 'hidden';
    document.body.append(tooltip);

    const projection = geoAlbers()
        .rotate([-2.6, 0])
        .center([0, 46.5])
        .parallels([44, 49])
        .scale(2700)
        .translate([250, 250]);
    const path = geoPath(projection);

    const root = createGroup(svg, 'map-root');
    const dataLayer = createGroup(root, 'data_layer');
    dataLayer.setAttribute('class', 'Blues');
    const background = createGroup(root, 'background');

    const response = await fetch(typeInfos.file);
    const {features} = await response.json();
    const values = getValues(table);

    const valueOf = (feature) => {
        const value = parseInt(values[feature.properties[typeInfos.keyCode]], 10);

        return Number.isNaN(value) ? 0 : value;
    };

    const allValues = features.map(valueOf);
    const scale = quantize(Math.min(...allValues), Math.max(...allValues));

    features.forEach((feature) => {
        // Certaines entités du fichier régions n'ont pas de géométrie
        const d = path(feature) ?? '';

        const outline = document.createElementNS(SVG_NS, 'path');
        outline.setAttribute('d', d);
        background.append(outline);

        const value = valueOf(feature);
        const area = document.createElementNS(SVG_NS, 'path');
        area.setAttribute('d', d);
        area.setAttribute('class', scale(value));
        area.addEventListener('mouseover', () => {
            tooltip.textContent = `${feature.properties[typeInfos.keyName]} / ${value}`;
            tooltip.style.visibility = 'visible';
        });
        area.addEventListener('mousemove', (event) => {
            tooltip.style.top = `${event.pageY - 10}px`;
            tooltip.style.left = `${event.pageX + 10}px`;
        });
        area.addEventListener('mouseout', () => {
            tooltip.style.visibility = 'hidden';
        });
        dataLayer.append(area);
    });
};

init();
