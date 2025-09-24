document.addEventListener('DOMContentLoaded', function () {
    const centerOfBolivia = [-16.5, -64.5];
    const map = L.map('map').setView(centerOfBolivia, 6);

    const baseLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    function getJSON(url) {
        return fetch(url).then(response => {
            if (!response.ok) {
                throw new Error(`Network response was not ok for ${url}`);
            }
            return response.json();
        });
    }

    const highlightStyle = { weight: 4, color: '#FFFF00', fillOpacity: 0.5 };

    Promise.all([
        getJSON('inundaciones_2014_poligono.json'),
        getJSON('departamento_completo.json')
    ])
    .then(([inundacionesData, departamentosData]) => {
        const tableBody = document.querySelector("#data-table tbody");
        tableBody.innerHTML = '';

        const inundacionesLayer = L.geoJSON(inundacionesData, {
            style: () => ({ color: "#0000FF", weight: 2, opacity: 0.7, fillOpacity: 0.3 }),
            onEachFeature: (feature, layer) => {
                const props = feature.properties || {};
                const areaHa = (props.sup_afect / 10000).toFixed(2);
                const layerId = L.Util.stamp(layer);

                const row = tableBody.insertRow();
                row.setAttribute('data-layer-id', layerId);
                row.innerHTML = `<td>${props.nom_mun || 'N/A'}</td><td>${props.nom_prov || 'N/A'}</td><td>${areaHa.toLocaleString('es-BO')}</td>`;

                row.addEventListener('mouseenter', () => layer.setStyle(highlightStyle));
                row.addEventListener('mouseleave', () => inundacionesLayer.resetStyle(layer));

                const tooltipContent = `<strong>Municipio:</strong> ${props.nom_mun || 'N/A'}<br><strong>Provincia:</strong> ${props.nom_prov || 'N/A'}<br><strong>Área Afectada:</strong> ${areaHa.toLocaleString('es-BO')} ha`;
                layer.bindTooltip(tooltipContent, { sticky: true });

                layer.on('mouseover', () => document.querySelector(`[data-layer-id="${layerId}"]`)?.classList.add('row-highlight'));
                layer.on('mouseout', () => document.querySelector(`[data-layer-id="${layerId}"]`)?.classList.remove('row-highlight'));
            }
        });

        const departamentosLayer = L.geoJSON(departamentosData, {
            style: () => ({ color: "#FF0000", weight: 2, opacity: 0.8, fillOpacity: 0.1 }),
            onEachFeature: (feature, layer) => {
                const props = feature.properties || {};
                layer.bindTooltip(`<strong>Departamento:</strong> ${props.ADM1_ES || 'No disponible'}`, { sticky: true });
            }
        });

        const baseMaps = { "OpenStreetMap": baseLayer };
        const overlayMaps = { "Inundaciones 2014": inundacionesLayer, "Departamentos": departamentosLayer };

        inundacionesLayer.addTo(map);
        departamentosLayer.addTo(map);
        L.control.layers(baseMaps, overlayMaps).addTo(map);
    })
    .catch(error => {
        console.error('Error al cargar o procesar archivos GeoJSON:', error);
        alert("No se pudieron cargar todos los datos del mapa. Revisa la consola para más detalles.");
    });

    // --- Lógica para la ventana flotante con Interact.js ---
    interact('#dialog-window')
        .draggable({
            allowFrom: '.dialog-header',
            listeners: {
                move(event) {
                    const target = event.target;
                    const x = (parseFloat(target.getAttribute('data-x')) || 0) + event.dx;
                    const y = (parseFloat(target.getAttribute('data-y')) || 0) + event.dy;

                    target.style.transform = `translate(${x}px, ${y}px)`;

                    target.setAttribute('data-x', x);
                    target.setAttribute('data-y', y);
                }
            },
            modifiers: [
                interact.modifiers.restrictRect({ restriction: 'parent' })
            ]
        })
        .resizable({
            edges: { top: true, left: true, bottom: true, right: true },
            listeners: {
                move: function (event) {
                    const target = event.target;
                    let x = (parseFloat(target.getAttribute('data-x')) || 0);
                    let y = (parseFloat(target.getAttribute('data-y')) || 0);

                    target.style.width = event.rect.width + 'px';
                    target.style.height = event.rect.height + 'px';

                    x += event.deltaRect.left;
                    y += event.deltaRect.top;

                    target.style.transform = `translate(${x}px, ${y}px)`;

                    target.setAttribute('data-x', x);
                    target.setAttribute('data-y', y);
                }
            }
        });
});
