/*
 * Cronograma institucional CCDB · Widget de la semana (solo lectura).
 *
 * Parámetros opcionales en la dirección:
 *   ?modo=proximos|semana   próximos 7 días sin domingo (predeterminado) o semana actual de lunes a sábado
 *   ?dias=5                 solo lunes a viernes
 *   ?area=sst,pastoral      solo esas áreas
 *   ?tema=oscuro            fondo oscuro
 */
(function () {
  'use strict';

  var C = window.CCDB_CONFIG;
  var L = window.CCDBLogic;
  var datos = window.CCDBData.crear(C);

  var AREAS = {};
  C.areas.forEach(function (a) { AREAS[a.id] = a; });

  var params = new URLSearchParams(location.search);
  var estado = {
    modo: params.get('modo') === 'semana' ? 'semana' : 'proximos',
    soloHabiles: params.get('dias') === '5',
    areas: (params.get('area') || '').split(',').map(function (s) { return s.trim(); }).filter(function (id) { return AREAS[id]; }),
    oscuro: params.get('tema') === 'oscuro',
    hoy: L.hoy(),
    actividades: [],
    cancelar: null,
    cancelarEspeciales: null,
    guardadas: [],
    rango: null
  };

  function $(id) { return document.getElementById(id); }

  function el(etiqueta, atributos, hijos) {
    var n = document.createElement(etiqueta);
    Object.keys(atributos || {}).forEach(function (k) {
      var v = atributos[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'texto') n.textContent = v;
      else if (k === 'clase') n.className = v;
      else if (k === 'estilo') n.setAttribute('style', v);
      else n.setAttribute(k, v);
    });
    (hijos || []).forEach(function (h) {
      if (h === null || h === undefined) return;
      n.appendChild(typeof h === 'string' ? document.createTextNode(h) : h);
    });
    return n;
  }

  function area(id) { return AREAS[id] || { id: id, nombre: 'Área sin configurar', color: '#848484' }; }

  /** Áreas de la actividad (varias si es conjunta): punto de color y nombre corto. */
  function etiquetasAreas(a, clase) {
    var hijos = [];
    L.areasDe(a).forEach(function (id, i) {
      if (i) hijos.push(el('span', { clase: 'separador-area', 'aria-hidden': 'true', texto: '·' }));
      hijos.push(el('span', { clase: 'area-item' }, [punto(id), area(id).corto || area(id).nombre]));
    });
    return el('span', { clase: clase }, hijos);
  }

  function punto(id) {
    return el('span', { clase: 'punto', 'aria-hidden': 'true', estilo: '--color-area:' + area(id).color });
  }

  /* ---------- Días visibles ---------- */
  function diasVisibles() {
    var dias;
    // El domingo nunca se muestra (casi nunca tiene actividades).
    if (estado.modo === 'semana') {
      dias = L.diasDeSemana(estado.hoy).slice(0, estado.soloHabiles ? 5 : 6);
    } else if (estado.soloHabiles) {
      dias = [];
      for (var d = estado.hoy; dias.length < 5; d = L.sumarDias(d, 1)) {
        if (!L.esFinDeSemana(d)) dias.push(d);
      }
    } else {
      // Igual que el fondo de escritorio: los próximos 7 días, saltando el domingo.
      dias = L.proximosDiasSinDomingo(estado.hoy, 7);
    }
    return dias;
  }

  function suscribir() {
    var dias = diasVisibles();
    var rango = dias[0] + '|' + dias[dias.length - 1];
    if (rango === estado.rango) return;
    estado.rango = rango;
    if (estado.cancelar) estado.cancelar();
    if (estado.cancelarEspeciales) estado.cancelarEspeciales();
    estado.guardadas = [];
    estado.cancelarEspeciales = datos.suscribirEspeciales(dias[0], dias[dias.length - 1], function (lista) {
      estado.guardadas = lista;
      dibujar();
    });
    estado.cancelar = datos.suscribir(dias[0], dias[dias.length - 1], function (lista) {
      estado.actividades = lista;
      $('w-aviso').hidden = datos.modo !== 'demo';
      if (datos.modo === 'demo') $('w-aviso').textContent = 'Modo demostración: actividades de ejemplo.';
      $('w-actualizado').textContent = 'Actualizado a las ' + horaActual();
      dibujar();
    }, function (err) {
      $('w-aviso').hidden = false;
      $('w-aviso').textContent = 'No se pudieron cargar las actividades. ' + err.message;
    });
  }

  function horaActual() {
    var d = new Date();
    return L.formatoHora(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'));
  }

  /* ---------- Dibujo ---------- */
  function dibujar() {
    var dias = diasVisibles();
    $('w-titulo').textContent = estado.modo === 'semana' ? 'Esta semana' : 'Próximos días';
    $('w-rango').textContent = L.formatoRango(dias[0], dias[dias.length - 1]);
    document.querySelectorAll('.w-modo__opcion').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.modo === estado.modo));
    });

    // Con ?area=…, una actividad conjunta se muestra si alguna de sus áreas coincide.
    var lista = estado.actividades.filter(function (a) {
      return !estado.areas.length || L.areasDe(a).some(function (id) { return estado.areas.indexOf(id) !== -1; });
    });
    var especiales = L.especialesEnRango(dias[0], dias[dias.length - 1], estado.guardadas || []);

    var cont = $('w-dias');
    cont.textContent = '';
    // El domingo, más angosto (casi nunca tiene actividades).
    cont.style.setProperty('--plantilla', dias.map(function (d) {
      return L.diaSemana(d) === 6 ? 'minmax(0, .5fr)' : 'minmax(0, 1fr)';
    }).join(' '));
    dias.forEach(function (dia) {
      var delDia = L.actividadesDelDia(lista, dia);
      var fd = L.leerFecha(dia);
      var esHoy = dia === estado.hoy;
      var pasado = dia < estado.hoy;
      var col = el('section', {
        clase: 'w-dia' + (esHoy ? ' w-dia--hoy' : '') + (pasado ? ' w-dia--pasado' : ''),
        'aria-label': L.mayuscula(L.formatoFechaLarga(dia)) + (esHoy ? ' (hoy)' : pasado ? ' (ya pasó)' : '')
      }, [
        el('h2', { clase: 'w-dia__cabeza' }, [
          el('span', { clase: 'w-dia__nombre', texto: L.mayuscula(L.DIAS[L.diaSemana(dia)]) }),
          el('span', { clase: 'w-dia__numero', texto: fd.d + ' ' + L.nombreMes(fd.m).slice(0, 3) }),
          esHoy ? el('span', { clase: 'w-hoy', texto: 'Hoy' }) : null
        ])
      ]);
      // Fechas especiales (festivos y conmemoraciones) arriba del día.
      var esp = L.especialesDelDia(especiales, dia);
      if (esp.length) {
        col.appendChild(el('ul', { clase: 'w-especiales' }, esp.map(function (x) {
          return el('li', { clase: 'w-especial w-especial--' + x.tipo }, [
            x.tipo === 'festivo' ? el('span', { clase: 'w-especial__tipo', texto: 'Festivo' }) : null,
            x.tipo === 'festivo' ? ' ' : null,
            x.titulo
          ]);
        })));
      }
      var ul = el('ul', { clase: 'w-lista' });
      if (!delDia.length) ul.appendChild(el('li', { clase: 'w-vacio', texto: 'Sin actividades' }));
      delDia.forEach(function (a) {
        // Todo en una misma línea: ÁREA · actividad · hora · fechas (si existen).
        var varios = a.fin && a.fin !== a.inicio;
        ul.appendChild(el('li', { clase: 'w-act', estilo: '--color-area:' + area(a.area).color }, [
          etiquetasAreas(a, 'w-act__area'),
          ' ',
          el('span', { clase: 'w-act__titulo', texto: a.titulo }),
          a.horaInicio ? ' ' : null,
          a.horaInicio ? el('span', { clase: 'w-act__hora', texto: L.formatoHora(a.horaInicio) }) : null,
          varios ? ' ' : null,
          varios ? el('span', { clase: 'w-act__rango', texto: L.formatoRangoBreve(a.inicio, a.fin) }) : null
        ]));
      });
      col.appendChild(ul);
      cont.appendChild(col);
    });

    // Leyenda: áreas filtradas (o todas).
    var leyenda = $('w-leyenda');
    leyenda.textContent = '';
    C.areas.filter(function (a) { return !estado.areas.length || estado.areas.indexOf(a.id) !== -1; })
      .forEach(function (a) { leyenda.appendChild(el('li', null, [punto(a.id), a.nombre])); });
  }

  function reloj() {
    var ahora = new Date();
    $('w-hora').textContent = horaActual();
    $('w-fecha').textContent = L.mayuscula(L.formatoFechaLarga(L.hoy(ahora)));
    // Cambio de día a medianoche: nuevo rango y nueva suscripción.
    var h = L.hoy(ahora);
    if (h !== estado.hoy) {
      estado.hoy = h;
      suscribir();
      dibujar();
    }
  }

  function cambiarModo(modo) {
    estado.modo = modo;
    params.set('modo', modo);
    try { history.replaceState(null, '', '?' + params.toString()); } catch (e) { /* file:// sin historial */ }
    suscribir();
    dibujar();
  }

  /* ---------- Inicio ---------- */
  if (estado.oscuro) {
    document.documentElement.setAttribute('data-tema', 'oscuro');
    document.querySelector('meta[name="theme-color"]').setAttribute('content', '#2d2d2d');
  }
  $('logo').src = estado.oscuro ? C.logo.blanco : C.logo.color;
  $('logo').alt = C.logo.alt;
  document.querySelectorAll('.w-modo__opcion').forEach(function (b) {
    b.addEventListener('click', function () { cambiarModo(b.dataset.modo); });
  });

  reloj();
  dibujar();
  // El reloj se ajusta al inicio de cada minuto.
  setTimeout(function () { reloj(); setInterval(reloj, 60000); }, (60 - new Date().getSeconds()) * 1000 + 50);
  // Al volver a la pestaña o reactivar el equipo, revisar la fecha.
  document.addEventListener('visibilitychange', function () { if (!document.hidden) reloj(); });

  datos.iniciar({ conSesion: false }).then(suscribir).catch(function (err) {
    $('w-aviso').hidden = false;
    $('w-aviso').textContent = 'No se pudo conectar con la base de datos. ' + err.message;
  });
})();
