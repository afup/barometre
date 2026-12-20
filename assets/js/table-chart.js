// Transforme les tableaux "table.highchart" en graphiques Apache ECharts.
// Les options sont lues dans les attributs data-graph-* hérités de l'ancien
// plugin jQuery highchartTable, puis complétées par les réglages propres au
// baromètre (ex-charts.js).
//
// Les tableaux sont lus tout de suite, avant que le tri n'ajoute ses icônes
// aux en-têtes ; la bibliothèque n'est chargée que sur les pages qui ont des
// graphiques.

// Couleurs du site de l'AFUP (afup/web), aussi utilisées par la feuille de style
const CHART_COLORS = {
    blue: '#007BBA', // afup-500
    lightBlue: '#36A7DF', // afup-300
    navy: '#2B3E74', // afup-700
    ruby: '#D50068', // ruby-500
    pink: '#ED95C0', // ruby-200
    text: '#3E3D40', // neutre-700
    muted: '#555555',
    grid: '#E5E7EB', // neutre-300
    axis: '#929292', // neutre-400
};

// Palette par défaut des séries
const THEME_COLORS = [CHART_COLORS.blue, CHART_COLORS.ruby, CHART_COLORS.navy, CHART_COLORS.lightBlue, CHART_COLORS.pink, '#1D2241', '#ED0678', '#929292'];

// Couleurs de l'ancienne palette encore codées en dur dans certains templates
const LEGACY_COLORS = {
    '#4c6eaf': CHART_COLORS.blue,
    '#343477': CHART_COLORS.blue,
    '#3d96ae': CHART_COLORS.pink,
    '#882d60': CHART_COLORS.ruby,
    '#a14679': CHART_COLORS.ruby,
    '#db843d': CHART_COLORS.ruby,
    '#80699b': CHART_COLORS.navy,
    '#89a54e': CHART_COLORS.lightBlue,
};

// Mode daltonien : palette d'Okabe et Ito, distinguable avec toutes les formes
// de daltonisme, complétée par des motifs sur les barres et les parts.
const COLORBLIND_COLORS = ['#0072B2', '#E69F00', '#009E73', '#CC79A7', '#56B4E9', '#D55E00', '#F0E442', '#000000'];
// Couleurs qui portent un sens (rouge = insatisfait, vert = satisfait) :
// remplacées par une échelle orange / bleu, qui garde l'ordre.
const COLORBLIND_SEMANTIC = {
    '#550000': '#D55E00',
    '#b73030': '#E69F00',
    '#e55039': '#D55E00',
    '#259433': '#56B4E9',
    '#008110': '#0072B2',
};
const COLORBLIND_STORAGE_KEY = 'barometre-colorblind';

const ALLOWED_GRAPH_TYPES = ['column', 'line', 'area', 'spline', 'pie'];
const LINE_TYPES = ['line', 'spline', 'area'];

// Pointillés des courbes (équivalents des dashStyle Highcharts, pour un trait de 2px)
const DASH_STYLES = {
    solid: 'solid',
    dot: [2, 6],
    dash: [8, 6],
    longdash: [16, 6],
    shortdash: [6, 2],
    shortdot: [2, 2],
    shortdashdot: [6, 2, 2, 2],
    dashdot: [8, 6, 2, 6],
    longdashdot: [16, 6, 2, 6],
};

// Symboles des points, dans l'ordre utilisé par Highcharts
const LINE_SYMBOLS = ['circle', 'diamond', 'rect', 'triangle'];

const CHART_HEIGHT = 400;

// Lit un attribut data-* en le convertissant comme le faisait jQuery.data()
// (nombres, booléens, JSON).
const data = (element, name) => {
    const value = element.getAttribute(`data-${name}`);

    if (value === null) {
        return undefined;
    }
    if (value === 'true') {
        return true;
    }
    if (value === 'false') {
        return false;
    }
    if (value === 'null') {
        return null;
    }
    if (String(+value) === value) {
        return +value;
    }
    if (/^(?:\{[\w\W]*\}|\[[\w\W]*\])$/.test(value)) {
        try {
            return JSON.parse(value);
        } catch {
            return value;
        }
    }

    return value;
};

// Couleur d'une série ou d'une part : celle du template, sauf en mode daltonien
const paletteColor = (table, index, color) => {
    if (table.colorblind) {
        const original = String(color || '').toLowerCase();
        if (COLORBLIND_SEMANTIC[original]) {
            return COLORBLIND_SEMANTIC[original];
        }
        // Les gris ("Non précisé", "Autre") restent gris
        if (/^#([0-9a-f])\1\1$|^#([0-9a-f]{2})\2\2$/.test(original)) {
            return original;
        }

        return COLORBLIND_COLORS[index % COLORBLIND_COLORS.length];
    }

    return color || table.colors[index % table.colors.length];
};

// En mode daltonien, les étiquettes blanches passent en noir sur un fond blanc,
// lisible sur toutes les couleurs et les motifs (dont le jaune et le bleu ciel).
const isWhite = (color) => ['#fff', '#ffffff', 'white'].includes(String(color).toLowerCase());
const readableLabel = (table, label) => {
    if (!table.colorblind || !label || !isWhite(label.color)) {
        return label;
    }

    const box = {color: '#000000', backgroundColor: 'rgba(255, 255, 255, 0.85)', padding: [1, 3], borderRadius: 2};

    return {...label, ...box, rich: label.rich ? {b: {...label.rich.b, color: '#000000'}} : undefined};
};

const modernColor = (color) => (typeof color === 'string' && LEGACY_COLORS[color.toLowerCase()]) || color;

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const formatNumber = (value) => new Intl.NumberFormat('fr-FR', {maximumFractionDigits: 0}).format(value).replace(/[  ]/g, ' ');

// Adresse de l'image d'une icône (.icon-xxx), telle que résolue par la feuille de style
const iconUrl = (className) => {
    const element = document.createElement('i');
    element.className = `icon ${className}`;
    element.style.position = 'absolute';
    element.style.visibility = 'hidden';
    document.body.append(element);
    const style = getComputedStyle(element);
    const mask = style.maskImage || style.webkitMaskImage || '';
    element.remove();

    const match = mask.match(/url\(["']?(.*?)["']?\)/);

    return match ? match[1] : null;
};

// Largeur d'un texte, pour savoir si une étiquette tient dans une barre
const measure = (() => {
    const context = document.createElement('canvas').getContext('2d');

    return (text, font) => {
        context.font = font;

        return context.measureText(text).width;
    };
})();

// Lecture du tableau : séries, catégories et options
const readTable = (table) => {
    const graphType = data(table, 'graph-type');
    if (!ALLOWED_GRAPH_TYPES.includes(graphType)) {
        throw new Error(`data-graph-type must be one of ${ALLOWED_GRAPH_TYPES.join(', ')}`);
    }

    const dataLabelsEnabled = data(table, 'graph-datalabels-enabled');
    const columns = [];
    let skippedColumns = 0;
    let stacked = false;

    table.querySelectorAll('thead th').forEach((th, indexTh) => {
        let serieType = data(th, 'graph-type');
        if (!ALLOWED_GRAPH_TYPES.includes(serieType)) {
            serieType = graphType;
        }

        const stack = data(th, 'graph-stack-group');
        if (stack) {
            stacked = true;
        }

        let serieDataLabelsEnabled = data(th, 'graph-datalabels-enabled');
        if (serieDataLabelsEnabled === undefined) {
            serieDataLabelsEnabled = dataLabelsEnabled;
        }

        const skip = data(th, 'graph-skip') == 1; // eslint-disable-line eqeqeq
        if (skip) {
            skippedColumns += 1;
        }

        columns[indexTh] = {
            name: th.textContent.replace(/\s+/g, ' ').trim(),
            skip,
            indexSerie: indexTh - skippedColumns - 1,
            type: serieType,
            stack,
            color: modernColor(data(th, 'graph-color')),
            dashStyle: String(data(th, 'graph-dash-style') || 'solid').toLowerCase(),
            dataLabelsEnabled: serieDataLabelsEnabled == 1, // eslint-disable-line eqeqeq
            dataLabelsColor: data(th, 'graph-datalabels-color') || data(table, 'graph-datalabels-color'),
        };
    });

    const series = columns.slice(1).filter((column) => !column.skip).map((column) => ({...column, points: []}));

    // Une ligne du premier tbody par catégorie
    const categories = [];
    const tbody = table.tBodies[0];
    Array.from(tbody ? tbody.rows : []).forEach((row) => {
        if (data(row, 'graph-skip')) {
            return;
        }

        row.querySelectorAll('td').forEach((td, indexTd) => {
            const column = columns[indexTd];
            if (!column || column.skip) {
                return;
            }

            if (indexTd === 0) {
                categories.push(td.textContent.replace(/\s+/g, ' ').trim());

                return;
            }

            const rawValue = td.textContent.trim();
            const serie = series[column.indexSerie];

            if (rawValue.length === 0) {
                serie.points.push(null);

                return;
            }

            const name = data(td, 'graph-name');
            serie.points.push({
                name: name !== undefined ? String(name) : rawValue,
                y: Math.round(parseFloat(rawValue.replace(/\s/g, '').replace(/,/, '.')) * 100) / 100,
                color: modernColor(data(td, 'graph-item-color')),
                highlight: !!data(td, 'graph-item-highlight'),
            });
        });
    });

    const caption = table.querySelector('caption');

    return {
        graphType,
        series,
        categories,
        stacked,
        stacking: data(table, 'graph-stacking') || 'normal',
        inverted: data(table, 'graph-inverted') == 1, // eslint-disable-line eqeqeq
        title: caption ? caption.textContent.trim() : '',
        legend: data(table, 'graph-legend-disabled') != '1', // eslint-disable-line eqeqeq
        colors: THEME_COLORS.map((color, index) => modernColor(data(table, `graph-color-${index + 1}`)) || color),
        groupPadding: data(table, 'graph-group-padding') || 0,
        lineWidth: data(table, 'graph-line-width') || 2,
        valueUnit: data(table, 'graph-value-unit'),
        datalabelsFormat: data(table, 'graph-datalabels-format'),
        tooltip: data(table, 'graph-tooltip-disabled') !== 1,
        labelsAlign: data(table, 'graph-xaxis-labels-align'),
        emoticon: table.classList.contains('highchart-emoticon'),
        icons: data(table, 'icons') || {},
        valueAndPercent: table.classList.contains('highchart-value-and-percent'),
        distribution: table.classList.contains('abstract-distribution-evolution'),
    };
};

// Les anciens formats Highcharts ("{point.series.name} : <br /> <b>{point.y}</b>")
// convertis en texte enrichi ECharts.
const legacyFormat = (format) => (params) => format
    .replace(/<br\s*\/?>\s*/gi, '\n')
    .replace(/\{point\.series\.name\}|\{series\.name\}/g, params.seriesName)
    .replace(/\{point\.y\}|\{y\}/g, params.value)
    .replace(/\{point\.name\}/g, params.name)
    .replace(/<b>(.*?)<\/b>/gi, '{b|$1}')
    .replace(/<[^>]+>/g, '');

const tooltip = (table, formatter) => ({
    show: table.tooltip,
    trigger: 'item',
    textStyle: {fontSize: 14, color: CHART_COLORS.text},
    formatter,
});

const pieOption = (table) => {
    const serie = table.series[0];
    const total = serie.points.reduce((sum, point) => sum + ((point && point.y) || 0), 0);
    const rich = {};
    const iconKeys = Object.keys(table.icons);

    if (table.emoticon) {
        iconKeys.forEach((name, index) => {
            const icon = table.icons[name];
            const url = icon.class ? iconUrl(icon.class) : null;
            if (url) {
                const size = parseInt(icon.size, 10) || 16;
                rich[`icon${index}`] = {width: size, height: size, backgroundColor: {image: url}};
            }
        });
    }

    const percentOf = (value) => (total ? (100 * value / total).toFixed(2) : '0.00');
    // Écran étroit : les étiquettes autour du camembert seraient coupées,
    // elles passent dans une légende sous le graphique.
    const legendBelow = table.narrow && serie.dataLabelsEnabled;
    const values = Object.fromEntries(serie.points.filter(Boolean).map((point) => [point.name, point.y]));

    return {
        tooltip: tooltip(table, (params) => `<strong>${escapeHtml(params.seriesName)}</strong><br>${escapeHtml(params.name)} : ${escapeHtml(params.value)}`),
        ...(legendBelow ? {
            legend: {
                show: true,
                bottom: 0,
                itemGap: 12,
                itemWidth: 12,
                itemHeight: 12,
                icon: 'circle',
                textStyle: {color: CHART_COLORS.text, fontSize: 13},
                formatter: (name) => (table.emoticon || table.valueAndPercent ? `${name} : ${percentOf(values[name])} %` : name),
            },
        } : {}),
        series: [{
            type: 'pie',
            name: serie.name,
            radius: legendBelow ? '62%' : '66%',
            center: legendBelow ? ['50%', `${Math.max(36, 48 - 4 * table.pieLegendRows)}%`] : ['50%', '50%'],
            selectedMode: 'single',
            selectedOffset: 12,
            itemStyle: {borderColor: '#ffffff', borderWidth: 1},
            label: {
                show: serie.dataLabelsEnabled && !legendBelow,
                color: '#000000',
                fontSize: 11,
                fontWeight: 'bold',
                overflow: 'none',
                rich,
                formatter(params) {
                    const percent = total ? (100 * params.value / total).toFixed(2) : '0.00';

                    if (table.valueAndPercent) {
                        return `${params.name} : ${params.value} (${percent}%)`;
                    }
                    if (table.emoticon) {
                        const index = iconKeys.indexOf(params.name);
                        const icon = rich[`icon${index}`] ? `{icon${index}|} ` : '';

                        return `${icon}${params.name} : ${percent}%`;
                    }

                    return params.name;
                },
            },
            labelLine: {length: 14, length2: 18},
            emphasis: {scale: true, scaleSize: 4},
            data: serie.points.filter(Boolean).map((point, index) => ({
                name: point.name,
                value: point.y,
                selected: point.highlight,
                itemStyle: {color: paletteColor(table, index, point.color)},
            })),
        }],
    };
};

// Graphiques à axes : barres (verticales ou horizontales) et courbes
const cartesianOption = (table) => {
    const {graphType, inverted, categories} = table;
    const isLine = LINE_TYPES.includes(graphType);
    const percentStacking = table.stacked && table.stacking === 'percent';

    // Totaux par catégorie pour l'empilement en pourcentage
    const totals = categories.map((_, index) => table.series.reduce((sum, serie) => sum + ((serie.points[index] && serie.points[index].y) || 0), 0));

    // Valeurs des courbes : salaires annuels en k€ par défaut,
    // valeur exacte en euros avec data-graph-value-unit="euro" (ex. TJM)
    const inEuros = table.valueUnit === 'euro';
    // Étiquettes des points : une décimale, pour distinguer 32,1 et 32,6 k€
    const formatValue = inEuros
        ? (value) => `${formatNumber(value)} €`
        : (value) => `${new Intl.NumberFormat('fr-FR', {maximumFractionDigits: 1}).format(value / 1000)} k€`;
    // Graduations de l'axe : entières, espacées d'au moins 1 k€ (minInterval)
    const formatAxis = inEuros ? formatValue : (value) => `${Math.round(value / 1000)} k€`;

    const series = table.series.map((serie, index) => {
        const type = LINE_TYPES.includes(serie.type) ? 'line' : 'bar';

        const option = {
            type,
            name: serie.name,
            data: serie.points.map((point, pointIndex) => {
                if (!point) {
                    return null;
                }
                const value = percentStacking ? (totals[pointIndex] ? 100 * point.y / totals[pointIndex] : 0) : point.y;

                return {value, point, itemStyle: point.color ? {color: paletteColor(table, pointIndex, point.color)} : undefined};
            }),
            stack: table.stacked && serie.stack ? `stack${serie.stack}` : undefined,
            color: paletteColor(table, index, serie.color),
            label: {
                show: serie.dataLabelsEnabled,
                color: serie.dataLabelsColor || CHART_COLORS.text,
                position: type === 'bar' && table.stacked ? 'inside' : 'top',
                fontSize: 11,
                fontWeight: 'bold',
            },
        };

        if (type === 'bar') {
            option.itemStyle = {borderColor: '#ffffff', borderWidth: 1};
            // Équivalents des groupPadding / pointPadding (0.1) de Highcharts
            const grouped = !table.stacked && table.series.length > 1;
            option.barCategoryGap = grouped
                ? `${Math.round(100 * 2 * table.groupPadding) || 10}%`
                : `${Math.round(100 * (1 - (1 - 2 * table.groupPadding) * 0.8))}%`;
            option.barGap = grouped ? '10%' : '25%';
        } else {
            option.lineStyle = {width: table.lineWidth, type: DASH_STYLES[serie.dashStyle] || 'solid'};
            option.symbol = LINE_SYMBOLS[index % LINE_SYMBOLS.length];
            option.symbolSize = 8;
            option.smooth = serie.type === 'spline';
            if (serie.type === 'area') {
                option.areaStyle = {opacity: 0.75};
            }
            // Seule la dernière valeur de chaque courbe est affichée, en couleur
            option.label = {show: false};
            option.labelLayout = {hideOverlap: true};
            option.endLabel = {
                show: true,
                distance: 8,
                fontSize: 12,
                fontWeight: 'bold',
                color: 'inherit',
                formatter: (params) => formatValue(params.value),
            };
        }

        // Répartition en pourcentage : étiquettes à partir de 5 %
        if (table.distribution) {
            option.label = {
                show: true,
                position: 'inside',
                color: '#ffffff',
                fontSize: 12,
                fontWeight: 'bold',
                formatter: (params) => (params.value < 5 ? '' : `${params.value.toFixed(1)} %`),
            };
        }

        if (table.datalabelsFormat) {
            option.label = {
                ...option.label,
                show: true,
                position: 'inside',
                lineHeight: 14,
                formatter: legacyFormat(table.datalabelsFormat),
                rich: {b: {fontWeight: 'bold', color: option.label.color, fontSize: 11}},
            };
        }

        return option;
    });

    // Barres empilées trop étroites (beaucoup d'années sur un téléphone) :
    // les étiquettes ne tiennent pas, les valeurs restent dans l'infobulle
    if (table.stacked && !inverted && table.slotWidth < 44) {
        series.forEach((serie) => {
            serie.label = {...serie.label, show: false};
        });
    }

    // Dans une pile, la première série est en haut, comme avant
    if (table.stacked) {
        series.reverse();
    }

    const categoryAxis = {
        type: 'category',
        data: categories,
        inverse: inverted,
        axisLine: {lineStyle: {color: CHART_COLORS.axis}},
        axisTick: {show: false},
        axisLabel: {
            color: CHART_COLORS.muted,
            fontSize: 12,
            // Années trop serrées : ECharts n'en garde qu'une sur deux (ou plus)
            interval: !inverted && table.slotWidth < 36 && categories.every((category) => /^\d{4}$/.test(String(category)))
                ? Math.ceil(40 / (table.slotWidth + 8)) - 1
                : 0,
            ...(inverted ? {width: table.labelWidth, overflow: 'break', align: table.labelsAlign || 'right'} : {width: table.bandWidth, overflow: 'break'}),
        },
    };

    const valueAxis = {
        type: 'value',
        scale: isLine,
        max: percentStacking ? 100 : undefined,
        minInterval: isLine && !inEuros ? 1000 : undefined,
        splitLine: {lineStyle: {color: CHART_COLORS.grid}},
        axisLabel: {
            color: CHART_COLORS.muted,
            fontSize: 12,
            formatter: isLine ? formatAxis : (value) => (value >= 10000 ? `${value / 1000}k` : value),
        },
    };

    return {
        tooltip: tooltip(table, (params) => {
            const point = params.data && params.data.point;

            return `<strong>${escapeHtml(params.seriesName)}</strong><br>${escapeHtml(categories[params.dataIndex])} : ${escapeHtml(point ? point.name : params.value)}`;
        }),
        grid: {left: 10, right: isLine ? 70 : 20, top: 20, bottom: table.legend ? 15 + 25 * table.legendRows : 15, containLabel: true},
        xAxis: inverted ? valueAxis : categoryAxis,
        yAxis: inverted ? categoryAxis : valueAxis,
        series,
    };
};

// Comptages simples : part et nombre de réponses sur chaque barre, en blanc
// dans la barre, ou en sombre à côté quand la barre est trop petite.
const isSingleCount = (table) => table.graphType === 'column'
    && !table.stacked
    && table.series.length === 1
    && table.series[0].name === 'Nombre de réponses'
    && !table.datalabelsFormat
    && !table.emoticon;

const countLabels = (table, chart) => {
    const serie = table.series[0];
    const total = serie.points.reduce((sum, point) => sum + ((point && point.y) || 0), 0);
    // Beaucoup de barres (ex. âge) : l'étiquette est écrite verticalement
    const vertical = !table.inverted && table.categories.length > 12;
    const fontSize = vertical ? 11 : 12;
    const font = `${fontSize}px ${getComputedStyle(chart.getDom()).fontFamily}`;
    // Sur deux lignes pour tenir dans la largeur d'une barre verticale
    const lines = (point) => {
        const percent = `${Math.round(100 * point.y / total)} %`;

        return table.inverted || vertical ? [`${percent}  (${point.y})`] : [percent, `(${point.y})`];
    };

    const update = () => {
        const toPixel = (category, value) => chart.convertToPixel({seriesIndex: 0}, table.inverted ? [value, category] : [category, value]);
        const first = toPixel(0, 0);
        const second = toPixel(1, 0);
        const bandWidth = first && second ? Math.abs(table.inverted ? second[1] - first[1] : second[0] - first[0]) * 0.8 : Infinity;

        const points = serie.points.map((point, index) => {
            if (!point) {
                return null;
            }

            const start = toPixel(index, 0);
            const end = toPixel(index, point.y);
            const length = Math.abs(table.inverted ? end[0] - start[0] : end[1] - start[1]);
            const textWidth = Math.max(...lines(point).map((line) => measure(line, font)));

            let fits;
            if (table.inverted || vertical) {
                fits = textWidth + 12 <= length;
            } else {
                fits = lines(point).length * 15 + 6 <= length && textWidth + 4 <= bandWidth;
            }

            let position = fits ? 'insideTop' : 'top';
            if (table.inverted) {
                position = fits ? 'insideRight' : 'right';
            }

            return {
                value: point.y,
                point,
                label: readableLabel(table, {
                    show: true,
                    position,
                    color: fits ? '#ffffff' : CHART_COLORS.text,
                    rotate: vertical ? 90 : 0,
                    align: vertical ? (fits ? 'right' : 'left') : undefined,
                    verticalAlign: vertical ? 'middle' : undefined,
                    distance: 5,
                    fontSize,
                    fontWeight: 'normal',
                    lineHeight: 15,
                    formatter: () => lines(point).join('\n'),
                }),
            };
        });

        chart.setOption({series: [{data: points}]});
    };

    // Laisse la place aux étiquettes placées au-dessus ou à côté des petites barres
    const padding = {boundaryGap: [0, table.inverted || vertical ? '15%' : '10%']};
    chart.setOption(table.inverted ? {xAxis: padding} : {yAxis: padding});
    update();

    return update;
};

const draw = (chart, table) => {
    const container = chart.getDom();
    const font = `13px ${getComputedStyle(container).fontFamily}`;

    // Largeur disponible pour une étiquette de catégorie
    table.slotWidth = container.clientWidth / Math.max(1, table.categories.length) - 8;
    table.bandWidth = Math.max(40, table.slotWidth);
    // Étiquettes à gauche des barres horizontales : moins larges sur téléphone
    table.labelWidth = Math.round(Math.min(260, Math.max(90, container.clientWidth * 0.38)));
    table.narrow = container.clientWidth < 560;
    // Beaucoup de barres verticales sur un écran étroit : barres horizontales
    table.invertedOriginal ??= table.inverted;
    table.inverted = table.invertedOriginal
        || (table.narrow && table.graphType === 'column' && !table.stacked && table.categories.length > 8);
    // Nombre de lignes de la légende, pour lui laisser la place sous le graphique
    let rows = 1;
    let rowWidth = 0;
    table.series.forEach((serie) => {
        const width = 30 + 5 + measure(serie.name, font) + 20;
        if (rowWidth + width > container.clientWidth - 20 && rowWidth > 0) {
            rows += 1;
            rowWidth = 0;
        }
        rowWidth += width;
    });
    table.legendRows = rows;
    // Lignes de la légende d'un camembert sur écran étroit (une part par entrée)
    if (table.graphType === 'pie' && table.series[0]) {
        let pieRows = 1;
        let pieRowWidth = 0;
        table.series[0].points.filter(Boolean).forEach((point) => {
            const width = 12 + 5 + measure(`${point.name} : 00.00 %`, font) + 12;
            if (pieRowWidth + width > container.clientWidth - 20 && pieRowWidth > 0) {
                pieRows += 1;
                pieRowWidth = 0;
            }
            pieRowWidth += width;
        });
        table.pieLegendRows = pieRows;
    }

    // Barres horizontales : une ligne par catégorie, au lieu de les tasser
    // dans la hauteur par défaut
    if (table.inverted && table.graphType === 'column') {
        const grouped = !table.stacked && table.series.length > 1;
        const rowHeight = grouped ? 12 * table.series.length + 12 : 26;
        const legendHeight = table.legend ? 15 + 25 * table.legendRows : 15;
        const height = Math.max(table.narrow ? 200 : CHART_HEIGHT, table.categories.length * rowHeight + 45 + legendHeight);
        if (container.style.height !== `${height}px`) {
            container.style.height = `${height}px`;
            chart.resize();
        }
    } else if (container.style.height !== `${CHART_HEIGHT}px`) {
        container.style.height = `${CHART_HEIGHT}px`;
        chart.resize();
    }

    const option = table.graphType === 'pie' ? pieOption(table) : cartesianOption(table);
    option.series.forEach((serie) => {
        serie.label = readableLabel(table, serie.label);
        // Une seule couleur à distinguer : pas besoin de motif
        if (serie.type !== 'pie' && option.series.length === 1) {
            serie.itemStyle = {...serie.itemStyle, decal: {symbol: 'none'}};
        }
    });

    chart.clear();
    chart.setOption({
        animation: false,
        color: table.colorblind ? COLORBLIND_COLORS : table.colors,
        // Description pour les lecteurs d'écran, et motifs en mode daltonien
        aria: {enabled: true, decal: {show: table.colorblind}},
        textStyle: {fontFamily: getComputedStyle(container).fontFamily},
        title: table.title ? {text: table.title, left: 'center'} : undefined,
        legend: {
            show: table.legend && table.graphType !== 'pie',
            bottom: 0,
            itemGap: 20,
            itemWidth: 30,
            itemHeight: 10,
            textStyle: {color: CHART_COLORS.text, fontSize: 13},
            // Dans l'ordre des colonnes du tableau, même quand la pile est inversée
            data: table.series.map((serie) => ({name: serie.name, icon: LINE_TYPES.includes(serie.type) ? undefined : 'circle'})),
        },
        ...option,
    });

    return isSingleCount(table) ? countLabels(table, chart) : null;
};

const render = (echarts, container, table) => {
    const chart = echarts.init(container, null, {renderer: 'svg'});
    let refresh = draw(chart, table);

    new ResizeObserver(() => {
        // Passage écran étroit / large : le graphique est redessiné (légende
        // des camemberts, barres horizontales)
        if ((container.clientWidth < 560) !== table.narrow && container.clientWidth > 0) {
            refresh = draw(chart, table);

            return;
        }
        chart.resize();
        if (refresh) {
            refresh();
        }
    }).observe(container);

    return {
        redraw() {
            refresh = draw(chart, table);
        },
    };
};

const storage = {
    get() {
        try {
            return localStorage.getItem(COLORBLIND_STORAGE_KEY) === '1';
        } catch {
            return false;
        }
    },
    set(enabled) {
        try {
            localStorage.setItem(COLORBLIND_STORAGE_KEY, enabled ? '1' : '0');
        } catch {
            // Stockage indisponible (navigation privée) : le choix vaut pour la page
        }
    },
};

// Interrupteur "Couleurs adaptées au daltonisme", placé avant le premier graphique
const colorblindToggle = (container, onChange) => {
    const label = document.createElement('label');
    label.className = 'colorblind-toggle';
    label.innerHTML = '<input type="checkbox" role="switch"> <span>Couleurs adaptées au daltonisme</span>';
    const input = label.querySelector('input');
    input.checked = storage.get();
    input.addEventListener('change', () => {
        storage.set(input.checked);
        onChange(input.checked);
    });
    container.before(label);

    return input.checked;
};

const charts = Array.from(document.querySelectorAll('table.highchart')).map((table) => {
    // Le graphique est placé juste avant le tableau (data-graph-container-before="1")
    const container = document.createElement('div');
    container.className = 'table-chart';
    container.style.height = `${CHART_HEIGHT}px`;
    table.before(container);

    return {container, element: table, table: readTable(table)};
});

// Sur mobile, un tableau affiché sous son graphique passe derrière une bascule
// Graphique / Tableau, pour ne pas doubler la longueur de la page.
const viewSwitch = (container, element) => {
    const nav = document.createElement('div');
    nav.className = 'view-switch';
    nav.setAttribute('role', 'group');
    nav.setAttribute('aria-label', 'Affichage');
    nav.innerHTML = '<button type="button" aria-pressed="true">Graphique</button><button type="button" aria-pressed="false">Tableau</button>';
    const [chartButton, tableButton] = nav.querySelectorAll('button');
    // Le tableau peut avoir été placé dans une boîte avec recherche (tables.js)
    const tableBox = () => element.closest('.table-box') ?? element;
    const show = (chart) => {
        chartButton.setAttribute('aria-pressed', String(chart));
        tableButton.setAttribute('aria-pressed', String(!chart));
        container.classList.toggle('max-lg:hidden', !chart);
        tableBox().classList.toggle('max-lg:hidden', chart);
    };
    chartButton.addEventListener('click', () => show(true));
    tableButton.addEventListener('click', () => show(false));
    container.before(nav);
    // Après tables.js, qui peut encore placer le tableau dans sa boîte
    queueMicrotask(() => show(true));
};

if (charts.length > 0) {
    let rendered = [];
    const colorblind = colorblindToggle(charts[0].container, (enabled) => {
        charts.forEach(({table}) => {
            table.colorblind = enabled;
        });
        rendered.forEach((chart) => chart.redraw());
    });
    charts.forEach(({table}) => {
        table.colorblind = colorblind;
    });
    charts.forEach(({container, element}) => {
        if (element.style.display !== 'none') {
            viewSwitch(container, element);
        }
    });

    import('echarts').then((echarts) => {
        rendered = charts.map(({container, table}) => render(echarts, container, table));
    });
}
