import Highcharts from 'highcharts';

// Transforme les tableaux "table.highchart" en graphiques Highcharts.
// Reprend le comportement de l'ancien plugin jQuery highchartTable pour les
// attributs data-graph-* utilisés par les templates, puis les réglages propres
// au baromètre (ex-charts.js).

const CHART_COLORS = {
    blue: '#4C6EAF',
    teal: '#5495ab',
    orange: '#cd8546',
    purple: '#7e6a9d',
    green: '#8fa156',
    text: '#333333',
    muted: '#555555',
    grid: '#eeeeee',
    axis: '#999999',
};

// Palette par défaut des séries
const THEME_COLORS = [CHART_COLORS.blue, CHART_COLORS.orange, CHART_COLORS.purple, CHART_COLORS.green, CHART_COLORS.teal, '#92A8CD', '#A47D7C', '#B5CA92', '#999999'];

// Couleurs de l'ancienne palette encore codées en dur dans certains templates
const LEGACY_COLORS = {
    '#343477': CHART_COLORS.blue,
    '#3d96ae': CHART_COLORS.teal,
    '#882d60': CHART_COLORS.orange,
    '#a14679': CHART_COLORS.orange,
    '#db843d': CHART_COLORS.orange,
    '#80699b': CHART_COLORS.purple,
    '#89a54e': CHART_COLORS.green,
};

const ALLOWED_GRAPH_TYPES = ['column', 'line', 'area', 'spline', 'pie'];

Highcharts.setOptions({
    chart: {
        style: {fontFamily: 'inherit'},
    },
    xAxis: {
        lineColor: CHART_COLORS.axis,
        tickLength: 0,
        labels: {style: {color: CHART_COLORS.muted, fontSize: '12px'}},
    },
    yAxis: {
        gridLineColor: CHART_COLORS.grid,
        labels: {style: {color: CHART_COLORS.muted, fontSize: '12px'}},
    },
    legend: {
        itemStyle: {color: CHART_COLORS.text, fontWeight: 'normal', fontSize: '13px'},
    },
    tooltip: {
        // Highcharts 12 utilise 0.8em par défaut, trop petit
        style: {fontSize: '14px'},
    },
    plotOptions: {
        column: {borderWidth: 1, borderColor: '#ffffff', pointPadding: 0.1},
    },
});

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

const modernColor = (color) => (typeof color === 'string' && LEGACY_COLORS[color.toLowerCase()]) || color;

const isGraphInvertedTable = (table) => data(table, 'graph-inverted') == 1; // eslint-disable-line eqeqeq

const iconHtml =(infos) => `<i class="icon ${infos.class}" style="font-size: ${infos.size}"></i> `;

const buildConfig = (table, container) => {
    const globalGraphType = data(table, 'graph-type');
    if (!ALLOWED_GRAPH_TYPES.includes(globalGraphType)) {
        throw new Error(`data-graph-type must be one of ${ALLOWED_GRAPH_TYPES.join(', ')}`);
    }

    const stackingType = data(table, 'graph-stacking') || 'normal';
    const dataLabelsEnabled = data(table, 'graph-datalabels-enabled');
    const isGraphInverted = data(table, 'graph-inverted') == 1; // eslint-disable-line eqeqeq

    // Une série par colonne (hors première colonne et colonnes data-graph-skip)
    const columns = [];
    let skippedColumns = 0;
    let graphIsStacked = false;

    table.querySelectorAll('thead th').forEach((th, indexTh) => {
        let serieGraphType = data(th, 'graph-type');
        if (!ALLOWED_GRAPH_TYPES.includes(serieGraphType)) {
            serieGraphType = globalGraphType;
        }

        const stackGroup = data(th, 'graph-stack-group');
        if (stackGroup) {
            graphIsStacked = true;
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
            label: th.textContent,
            skip,
            indexTd: indexTh - skippedColumns - 1,
            color: data(th, 'graph-color'),
            dashStyle: data(th, 'graph-dash-style') || 'solid',
            dataLabelsEnabled: serieDataLabelsEnabled == 1, // eslint-disable-line eqeqeq
            dataLabelsColor: data(th, 'graph-datalabels-color') || data(table, 'graph-datalabels-color'),
            graphType: serieGraphType === 'column' && isGraphInverted ? 'bar' : serieGraphType,
            stack: stackGroup,
        };
    });

    const series = [];
    columns.forEach((column, indexColumn) => {
        if (indexColumn === 0 || column.skip) {
            return;
        }

        series.push({
            name: column.label,
            data: [],
            type: column.graphType,
            stack: column.stack,
            color: column.color,
            visible: true,
            yAxis: 0,
            dashStyle: column.dashStyle,
            marker: {enabled: false},
            dataLabels: {
                enabled: column.dataLabelsEnabled,
                color: column.dataLabelsColor,
                align: data(table, 'graph-datalabels-align') || (globalGraphType === 'column' && isGraphInverted ? undefined : 'center'),
            },
        });
    });

    // Valeurs : une ligne du premier tbody par catégorie
    const xValues = [];
    const tbody = table.tBodies[0];
    Array.from(tbody ? tbody.rows : []).forEach((row) => {
        if (data(row, 'graph-skip')) {
            return;
        }

        row.querySelectorAll('td').forEach((td, indexTd) => {
            const column = columns[indexTd];
            if (column.skip) {
                return;
            }

            if (indexTd === 0) {
                xValues.push(td.textContent);

                return;
            }

            const rawValue = td.textContent;
            const serie = series[column.indexTd];

            if (rawValue.length === 0) {
                serie.data.push(null);

                return;
            }

            const name = data(td, 'graph-name');
            const point = {
                name: name !== undefined ? name : rawValue,
                y: Math.round(parseFloat(rawValue.replace(/\s/g, '').replace(/,/, '.')) * 100) / 100,
                x: data(td, 'graph-x'),
            };

            if (column.graphType === 'pie' && data(td, 'graph-item-highlight')) {
                point.sliced = 1;
            }

            const itemColor = data(td, 'graph-item-color');
            if (itemColor !== undefined) {
                point.color = itemColor;
            }

            serie.data.push(point);
        });
    });

    const colors = THEME_COLORS.map((color, index) => {
        const tableColor = data(table, `graph-color-${index + 1}`);

        return tableColor !== undefined ? tableColor : color;
    });

    const caption = table.querySelector('caption');
    const graphTitle = caption ? caption.textContent : '';
    const lineWidth = data(table, 'graph-line-width') || 2;

    return {
        colors,
        chart: {
            renderTo: container,
            inverted: isGraphInverted,
            marginTop: null,
            marginRight: null,
            marginBottom: null,
            marginLeft: null,
            spacingTop: 10,
            height: null,
        },
        title: {text: graphTitle},
        subtitle: {text: ''},
        legend: {
            enabled: data(table, 'graph-legend-disabled') != '1', // eslint-disable-line eqeqeq
            layout: 'horizontal',
            symbolWidth: 30,
            x: 15,
            y: 0,
        },
        xAxis: {
            categories: xValues,
            reversed: false,
            opposite: false,
            showLastLabel: true,
            tickInterval: null,
            labels: {
                enabled: true,
                style: {},
            },
            min: null,
            max: null,
            alternateGridColor: null,
            title: {text: null},
            gridLineWidth: 0,
            gridLineDashStyle: 'ShortDot',
            tickmarkPlacement: 'between',
            lineWidth: 0,
        },
        yAxis: [{
            title: {text: null},
            max: null,
            min: null,
            reversed: false,
            opposite: false,
            tickInterval: null,
            labels: {rotation: 0},
            startOnTick: true,
            endOnTick: true,
            stackLabels: {enabled: false},
        }],
        tooltip: {
            formatter() {
                const xValue = xValues[this.point.x] !== undefined ? xValues[this.point.x] : this.point.x;
                if (globalGraphType === 'pie') {
                    return `<strong>${this.series.name}</strong><br />${xValue} : ${this.point.y}`;
                }

                return `<strong>${this.series.name}</strong><br />${xValue} : ${this.point.name}`;
            },
        },
        credits: {enabled: false},
        plotOptions: {
            line: {
                dataLabels: {enabled: true},
                lineWidth,
            },
            area: {
                lineWidth,
                shadow: true,
                fillOpacity: 0.75,
            },
            pie: {
                allowPointSelect: true,
                dataLabels: {enabled: true},
                showInLegend: false,
                size: '80%',
            },
            series: {
                animation: false,
                stickyTracking: false,
                stacking: graphIsStacked ? stackingType : null,
                groupPadding: data(table, 'graph-group-padding') || 0,
            },
        },
        series,
    };
};

// Réglages propres au baromètre, appliqués avant le rendu
const customize = (table, config) => {
    const graphType = data(table, 'graph-type');

    config.series.forEach((serie) => {
        serie.color = modernColor(serie.color);
        serie.data.forEach((point) => {
            if (point && point.color) {
                point.color = modernColor(point.color);
            }
        });
    });

    if (table.classList.contains('highchart-emoticon')) {
        const icons = data(table, 'icons');

        if (graphType !== 'column') {
            config.plotOptions.series = {
                dataLabels: {
                    useHTML: true,
                    formatter() {
                        const label = `<b>${this.point.name}</b> : ${this.percentage.toFixed(2)}%`;

                        return icons[this.point.name] === undefined ? label : iconHtml(icons[this.point.name]) + label;
                    },
                },
            };
        } else {
            config.xAxis.labels.useHTML = true;
            config.xAxis.labels.formatter = function () {
                const value = this.value.trim();

                return icons[value] === undefined ? value : iconHtml(icons[value]) + value;
            };
        }
    }

    if (table.classList.contains('highchart-value-and-percent')) {
        config.plotOptions.series = {
            dataLabels: {
                useHTML: true,
                formatter() {
                    return `<b>${this.point.name}</b> : ${this.y} (${this.percentage.toFixed(2)}%)`;
                },
            },
        };
    }

    if (table.classList.contains('abstract-distribution-evolution')) {
        config.plotOptions.series.dataLabels = {
            useHTML: true,
            formatter() {
                if (this.percentage === undefined || this.percentage < 5) {
                    return undefined;
                }

                return `${this.percentage.toFixed(1)} %`;
            },
            style: {fontSize: '12px', fontWeight: 'bold', textOutline: 'none'},
        };
    }

    if (graphType === 'line') {
        // Par défaut les courbes sont des salaires annuels, affichés en k€.
        // data-graph-value-unit="euro" affiche la valeur exacte en euros (ex. TJM).
        const formatValue = data(table, 'graph-value-unit') === 'euro'
            ? (value) => `${Highcharts.numberFormat(value, 0, ',', ' ')} €`
            : (value) => `${Math.round(value / 1000)} k€`;

        config.series.forEach((serie) => {
            serie.lineWidth = 2;
            serie.marker = {enabled: true, radius: 4};
            // Seule la dernière valeur de chaque courbe est affichée, en couleur
            serie.dataLabels = {
                enabled: true,
                align: 'left',
                x: 6,
                verticalAlign: 'middle',
                style: {fontSize: '12px', fontWeight: 'bold', textOutline: 'none'},
                formatter() {
                    if (this.point.index !== this.series.points.length - 1) {
                        return null;
                    }

                    return `<span style="color: ${this.series.color}">${formatValue(this.y)}</span>`;
                },
            };
        });
        config.yAxis.forEach((axis) => {
            axis.labels = axis.labels || {};
            axis.labels.formatter = function () {
                return formatValue(this.value);
            };
        });
        config.chart.marginRight = 60;
    }

    // Comptages simples : on affiche la part et le nombre de réponses au bout de chaque barre
    const isSingleCountColumn = graphType === 'column'
        && !config.plotOptions.series.stacking
        && config.series.length === 1
        && config.series[0].name.trim() === 'Nombre de réponses';
    if (isSingleCountColumn && !data(table, 'graph-datalabels-format') && !table.classList.contains('highchart-emoticon')) {
        const total = config.series[0].data.reduce((sum, point) => sum + ((point && point.y) || 0), 0);
        // Beaucoup de barres (ex. âge) : l'étiquette est plus large que la barre,
        // on l'écrit verticalement.
        const vertical = !isGraphInvertedTable(table) && config.xAxis.categories.length > 12;

        // Étiquette en blanc dans le haut de la barre, ou au-dessus en sombre
        // quand la barre est trop petite pour la contenir.
        const labelInside = {inside: true, color: '#ffffff', y: vertical ? 6 : 4};
        const labelOutside = {inside: false, color: CHART_COLORS.text, y: vertical ? -4 : 0};

        config.series[0].dataLabels = {
            enabled: true,
            ...labelInside,
            verticalAlign: 'top',
            align: vertical ? 'right' : 'center',
            rotation: vertical ? -90 : 0,
            crop: false,
            overflow: 'allow',
            allowOverlap: vertical,
            style: {fontSize: vertical ? '11px' : '12px', fontWeight: 'normal', textOutline: 'none'},
            formatter() {
                const percent = `${Math.round(100 * this.y / total)} %`;

                // Sur deux lignes pour tenir dans la largeur d'une barre
                return vertical ? `${percent}  (${this.y})` : `${percent}<br>(${this.y})`;
            },
        };

        const fits = (point) => {
            const label = point.dataLabel;
            const shape = point.shapeArgs;
            if (!label || !shape) {
                return true;
            }

            return vertical
                ? label.width + 8 <= shape.height
                : label.height + 4 <= shape.height && label.width <= shape.width;
        };

        config.chart.events = {
            render() {
                let changed = false;
                this.series[0].points.forEach((point) => {
                    const inside = fits(point);
                    const current = point.options.dataLabels ? point.options.dataLabels.inside : true;
                    if (inside !== (current !== false)) {
                        const outside = vertical
                            ? {...labelOutside, align: 'left', verticalAlign: 'bottom'}
                            : {...labelOutside, verticalAlign: 'bottom'};
                        point.update({dataLabels: inside ? {...labelInside, align: vertical ? 'right' : 'center', verticalAlign: 'top'} : outside}, false);
                        changed = true;
                    }
                });
                if (changed) {
                    this.redraw(false);
                }
            },
        };

        // Laisse la place aux étiquettes placées au-dessus des petites barres
        config.yAxis[0].maxPadding = vertical ? 0.15 : 0.1;
    }

    if (data(table, 'graph-datalabels-format')) {
        config.plotOptions.series.dataLabels = {
            useHTML: true,
            format: data(table, 'graph-datalabels-format'),
        };
    }

    if (data(table, 'graph-tooltip-disabled') === 1) {
        config.tooltip = {enabled: false};
    }

    const align = data(table, 'graph-xaxis-labels-align');
    if (align !== undefined) {
        config.xAxis.labels.align = align;
    }
};

document.querySelectorAll('table.highchart').forEach((table) => {
    // Le graphique est placé juste avant le tableau (data-graph-container-before="1")
    const container = document.createElement('div');
    table.before(container);

    const config = buildConfig(table, container);
    customize(table, config);
    Highcharts.chart(config);
});
