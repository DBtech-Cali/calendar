/*
 * Capa de datos del Cronograma institucional CCDB.
 *
 * Dos modos con la misma interfaz:
 *   - Demostración: sin configuración de Firebase. Guarda en localStorage de
 *     este navegador, con datos de ejemplo. Contraseñas: "demo" (líderes) y
 *     "admin" (administrador).
 *   - Firebase: Firestore + Authentication. El SDK se carga desde gstatic solo
 *     si hay configuración. Dos cuentas:
 *       · edición (líderes de proceso): actividades;
 *       · administrador: actividades y fechas especiales.
 *     La persona escribe solo la contraseña; se prueba primero como líder y
 *     luego como administrador.
 *
 * Colecciones: "actividades" y "fechasEspeciales" ({ fecha, titulo, tipo }).
 *
 * Interfaz:
 *   iniciar({ conSesion }) → Promise
 *   suscribir(desde, hasta, alRecibir, alFallar) → función para cancelar
 *   suscribirEspeciales(desde, hasta, alRecibir, alFallar) → función para cancelar
 *   haySesion(), esAdmin(), alCambiarSesion(fn), ingresar(clave), salir()
 *   crear(actividades), actualizar(id, datos), eliminar(ids), consultar(desde, hasta)
 *   crearEspecial(datos), eliminarEspecial(id)
 */
(function (raiz) {
  'use strict';

  var L = raiz.CCDBLogic;
  var COLECCION = 'actividades';
  var COLECCION_ESPECIALES = 'fechasEspeciales';
  var CLAVE_DATOS = 'ccdb-cronograma-demo-v2';
  var CLAVE_ESPECIALES = 'ccdb-cronograma-demo-especiales-v1';
  var CLAVE_SESION = 'ccdb-cronograma-demo-sesion';
  var CLAVE_DEMO = 'demo';
  var CLAVE_DEMO_ADMIN = 'admin';
  var MARGEN_DIAS = 60; // para traer actividades largas que empezaron antes del rango

  /* Acceso seguro a localStorage (puede estar bloqueado). */
  var memoria = {};
  var almacen = {
    leer: function (k) {
      try { return raiz.localStorage.getItem(k); } catch (e) { return memoria[k] || null; }
    },
    escribir: function (k, v) {
      try { raiz.localStorage.setItem(k, v); } catch (e) { memoria[k] = v; }
    },
    borrar: function (k) {
      try { raiz.localStorage.removeItem(k); } catch (e) { delete memoria[k]; }
    }
  };

  /** Solo los campos del modelo. areasExtra solo si hay áreas adicionales. */
  function limpiar(act) {
    var a = L.normalizar(act);
    var x = { titulo: a.titulo, area: a.area, inicio: a.inicio, fin: a.fin, horaInicio: a.horaInicio };
    if (a.areasExtra.length) x.areasExtra = a.areasExtra;
    return x;
  }

  function limpiarEspecial(e) {
    return { fecha: String(e.fecha || '').trim(), titulo: String(e.titulo || '').trim().replace(/\s+/g, ' '), tipo: e.tipo };
  }

  /* ================================================================== */
  /* Modo demostración                                                   */
  /* ================================================================== */

  /** Actividades inventadas alrededor de la semana actual. */
  function datosDeEjemplo() {
    var lunes = L.inicioSemana(L.hoy());
    var d = function (n) { return L.sumarDias(lunes, n); };
    var lista = [
      { titulo: 'Reunión de líderes de proceso', area: 'administracion', inicio: d(0), horaInicio: '08:00' },
      { titulo: 'Eucaristía de inicio de semana', area: 'pastoral', inicio: d(0), horaInicio: '07:00' },
      { titulo: 'Visita del delegado inspectorial de pastoral', area: 'inspectorial', inicio: d(1), fin: d(4) },
      { titulo: 'Pausa activa', area: 'sst', inicio: d(1), horaInicio: '10:00' },
      { titulo: 'Capacitación en primeros auxilios', area: 'sst', inicio: d(2), horaInicio: '14:00' },
      { titulo: 'Comité de convivencia', area: 'gestion-humana', inicio: d(2), horaInicio: '15:00' },
      { titulo: 'Ensayo de la banda', area: 'musica', inicio: d(3), horaInicio: '16:00' },
      { titulo: 'Fiesta de los empleados', area: 'gestion-humana', areasExtra: ['pastoral', 'administracion'], inicio: d(4), horaInicio: '15:00' },
      { titulo: 'Jornada recreativa', area: 'oratorio', inicio: d(5), horaInicio: '09:00' },
      { titulo: 'Tarde de integración', area: 'bienestar', inicio: d(-3), horaInicio: '14:00' },
      { titulo: 'Entrega de informes de gestión', area: 'administracion', inicio: d(-5) },
      { titulo: 'Inscripciones de nuevos estudiantes', area: 'etdh', inicio: d(7), fin: d(11) },
      { titulo: 'Auditoría interna de procesos', area: 'calidad', inicio: d(8), fin: d(9) },
      { titulo: 'Rosario comunitario', area: 'pastoral', inicio: d(9), horaInicio: '12:00' },
      { titulo: 'Encuentro de familias', area: 'proteccion', inicio: d(9), horaInicio: '10:00' },
      { titulo: 'Clase abierta de guitarra', area: 'musica', inicio: d(9), horaInicio: '15:00' },
      { titulo: 'Salida pedagógica', area: 'externado', inicio: d(11), horaInicio: '07:30' },
      { titulo: 'Simulacro de evacuación', area: 'sst', inicio: d(16), horaInicio: '10:00' },
      { titulo: 'Convivencia de fin de año', area: 'bienestar', inicio: d(18) }
    ];
    return lista.map(function (a) {
      var x = limpiar(a);
      x.id = L.nuevoId();
      x.actualizado = Date.now();
      return x;
    });
  }

  function especialesDeEjemplo() {
    var lunes = L.inicioSemana(L.hoy());
    return [
      { titulo: 'Conmemoración de ejemplo', tipo: 'conmemoracion', fecha: L.sumarDias(lunes, 2) },
      { titulo: 'Día de un rol de la institución (ejemplo)', tipo: 'conmemoracion', fecha: L.sumarDias(lunes, 10) }
    ].map(function (e) { var x = limpiarEspecial(e); x.id = L.nuevoId(); return x; });
  }

  function crearDemo() {
    var oyentes = [];
    var oyentesEspeciales = [];
    var oyentesSesion = [];

    function leerLista(clave, ejemplo, campo) {
      var crudo = almacen.leer(clave);
      if (crudo) {
        try { var o = JSON.parse(crudo); if (Array.isArray(o[campo])) return o[campo]; } catch (e) { /* datos dañados: se regeneran */ }
      }
      var lista = ejemplo();
      var obj = { version: 1 }; obj[campo] = lista;
      almacen.escribir(clave, JSON.stringify(obj));
      return lista;
    }
    function leerTodo() { return leerLista(CLAVE_DATOS, datosDeEjemplo, 'actividades'); }
    function leerEspeciales() { return leerLista(CLAVE_ESPECIALES, especialesDeEjemplo, 'especiales'); }

    function guardarTodo(lista) {
      almacen.escribir(CLAVE_DATOS, JSON.stringify({ version: 1, actividades: lista }));
      avisar();
    }
    function guardarEspeciales(lista) {
      almacen.escribir(CLAVE_ESPECIALES, JSON.stringify({ version: 1, especiales: lista }));
      avisarEspeciales();
    }

    function avisar() {
      var todo = leerTodo();
      oyentes.forEach(function (o) { o.entregar(todo); });
    }
    function avisarEspeciales() {
      var todo = leerEspeciales();
      oyentesEspeciales.forEach(function (o) { o.entregar(todo); });
    }
    function avisarSesion() { oyentesSesion.forEach(function (fn) { fn(haySesion()); }); }

    // Cambios hechos en otra pestaña (por ejemplo, el widget abierto aparte).
    try {
      raiz.addEventListener('storage', function (ev) {
        if (ev.key === CLAVE_DATOS) avisar();
        if (ev.key === CLAVE_ESPECIALES) avisarEspeciales();
        if (ev.key === CLAVE_SESION) avisarSesion();
      });
    } catch (e) { /* sin eventos de almacenamiento */ }

    function haySesion() { var s = almacen.leer(CLAVE_SESION); return s === '1' || s === 'admin'; }
    function esAdmin() { return almacen.leer(CLAVE_SESION) === 'admin'; }

    function exigirSesion() {
      if (!haySesion()) return Promise.reject(new Error('Necesitas ingresar con la contraseña para hacer cambios.'));
      return Promise.resolve();
    }
    function exigirAdmin() {
      if (!esAdmin()) return Promise.reject(new Error('Solo el administrador puede manejar las fechas especiales.'));
      return Promise.resolve();
    }

    function suscribirLista(lista, leer, desde, hasta, alRecibir, filtro) {
      var oyente = { entregar: function (todo) { alRecibir(todo.filter(function (x) { return filtro(x, desde, hasta); })); } };
      lista.push(oyente);
      setTimeout(function () { oyente.entregar(leer()); }, 0);
      return oyente;
    }

    return {
      modo: 'demo',
      iniciar: function () { leerTodo(); leerEspeciales(); return Promise.resolve(); },

      suscribir: function (desde, hasta, alRecibir) {
        var o = suscribirLista(oyentes, leerTodo, desde, hasta, alRecibir, L.tocaRango);
        return function () { oyentes = oyentes.filter(function (x) { return x !== o; }); };
      },

      suscribirEspeciales: function (desde, hasta, alRecibir) {
        var o = suscribirLista(oyentesEspeciales, leerEspeciales, desde, hasta, alRecibir,
          function (x, d, h) { return x.fecha >= d && x.fecha <= h; });
        return function () { oyentesEspeciales = oyentesEspeciales.filter(function (x) { return x !== o; }); };
      },

      haySesion: haySesion,
      esAdmin: esAdmin,
      alCambiarSesion: function (fn) { oyentesSesion.push(fn); },

      ingresar: function (clave) {
        if (clave === CLAVE_DEMO_ADMIN) almacen.escribir(CLAVE_SESION, 'admin');
        else if (clave === CLAVE_DEMO) almacen.escribir(CLAVE_SESION, '1');
        else return Promise.reject(new Error('La contraseña no es correcta. En el modo demostración es "demo" (o "admin" para el administrador).'));
        avisarSesion();
        return Promise.resolve();
      },

      salir: function () {
        almacen.borrar(CLAVE_SESION);
        avisarSesion();
        return Promise.resolve();
      },

      crear: function (actividades) {
        return exigirSesion().then(function () {
          var todo = leerTodo();
          actividades.forEach(function (a) {
            var x = limpiar(a); x.id = L.nuevoId(); x.actualizado = Date.now(); todo.push(x);
          });
          guardarTodo(todo);
        });
      },

      actualizar: function (id, datos) {
        return exigirSesion().then(function () {
          var todo = leerTodo();
          var i = todo.findIndex(function (a) { return a.id === id; });
          if (i === -1) throw new Error('La actividad ya no existe. Puede que alguien la haya eliminado.');
          var x = limpiar(datos); x.id = id; x.actualizado = Date.now(); todo[i] = x;
          guardarTodo(todo);
        });
      },

      eliminar: function (ids) {
        return exigirSesion().then(function () {
          guardarTodo(leerTodo().filter(function (a) { return ids.indexOf(a.id) === -1; }));
        });
      },

      consultar: function (desde, hasta) {
        return Promise.resolve(leerTodo().filter(function (a) { return L.tocaRango(a, desde, hasta); }));
      },

      crearEspecial: function (datos) {
        return exigirAdmin().then(function () {
          var todo = leerEspeciales();
          var x = limpiarEspecial(datos); x.id = L.nuevoId(); todo.push(x);
          guardarEspeciales(todo);
        });
      },

      eliminarEspecial: function (id) {
        return exigirAdmin().then(function () {
          guardarEspeciales(leerEspeciales().filter(function (x) { return x.id !== id; }));
        });
      },

      /* Solo demostración: volver a los datos de ejemplo. */
      reiniciar: function () { almacen.borrar(CLAVE_DATOS); almacen.borrar(CLAVE_ESPECIALES); avisar(); avisarEspeciales(); }
    };
  }

  /* ================================================================== */
  /* Modo Firebase                                                       */
  /* ================================================================== */

  function cargarScript(src) {
    return new Promise(function (ok, falla) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = function () { ok(); };
      s.onerror = function () { falla(new Error('No se pudo cargar ' + src + '. Revisa la conexión a internet.')); };
      document.head.appendChild(s);
    });
  }

  function esErrorDeClave(err) {
    var c = err && err.code ? err.code : '';
    return c === 'auth/wrong-password' || c === 'auth/invalid-credential' || c === 'auth/invalid-login-credentials' || c === 'auth/user-not-found';
  }

  function mensajeDeError(err) {
    var c = err && err.code ? err.code : '';
    if (esErrorDeClave(err)) return 'La contraseña no es correcta.';
    if (c === 'auth/too-many-requests') return 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.';
    if (c === 'auth/network-request-failed' || c === 'unavailable') return 'No hay conexión con el servidor. Revisa internet e intenta de nuevo.';
    if (c === 'permission-denied') return 'No tienes permiso para hacer este cambio. Vuelve a ingresar con la contraseña.';
    return (err && err.message) || 'Ocurrió un error inesperado.';
  }

  function errorDeLectura(err) {
    return new Error(err && err.code === 'permission-denied'
      ? 'La base de datos no permite leer. Revisa que las reglas de firestore.rules estén publicadas en Firebase.'
      : mensajeDeError(err));
  }

  function crearFirebase(config) {
    var fb, db, auth;
    var oyentesSesion = [];
    var usuario = null;

    function envolver(p) {
      return p.catch(function (err) { throw new Error(mensajeDeError(err)); });
    }

    function conMarca(x) {
      x.actualizado = fb.firestore.FieldValue.serverTimestamp();
      return x;
    }

    function esAdmin() {
      return !!(usuario && config.correoAdmin && usuario.email === config.correoAdmin);
    }

    return {
      modo: 'firebase',

      iniciar: function (opciones) {
        var conSesion = !opciones || opciones.conSesion !== false;
        var base = 'https://www.gstatic.com/firebasejs/' + config.versionFirebase + '/';
        var p = cargarScript(base + 'firebase-app-compat.js');
        if (conSesion) p = p.then(function () { return cargarScript(base + 'firebase-auth-compat.js'); });
        return p.then(function () { return cargarScript(base + 'firebase-firestore-compat.js'); })
          .then(function () {
            fb = raiz.firebase;
            fb.initializeApp(config.firebase);
            db = fb.firestore();
            if (conSesion) {
              auth = fb.auth();
              return new Promise(function (ok) {
                var primera = true;
                auth.onAuthStateChanged(function (u) {
                  usuario = u;
                  oyentesSesion.forEach(function (fn) { fn(!!u); });
                  if (primera) { primera = false; ok(); }
                });
              });
            }
          });
      },

      suscribir: function (desde, hasta, alRecibir, alFallar) {
        return db.collection(COLECCION)
          .where('inicio', '>=', L.sumarDias(desde, -MARGEN_DIAS))
          .where('inicio', '<=', hasta)
          .onSnapshot(function (snap) {
            var lista = [];
            snap.forEach(function (doc) {
              var a = doc.data();
              a.id = doc.id;
              if ((a.fin || a.inicio) >= desde) lista.push(a);
            });
            alRecibir(lista);
          }, function (err) { if (alFallar) alFallar(errorDeLectura(err)); });
      },

      suscribirEspeciales: function (desde, hasta, alRecibir, alFallar) {
        return db.collection(COLECCION_ESPECIALES)
          .where('fecha', '>=', desde)
          .where('fecha', '<=', hasta)
          .onSnapshot(function (snap) {
            var lista = [];
            snap.forEach(function (doc) { var x = doc.data(); x.id = doc.id; lista.push(x); });
            alRecibir(lista);
          }, function (err) {
            // Si las reglas aún no permiten leer fechas especiales, el calendario sigue funcionando.
            if (alFallar) alFallar(errorDeLectura(err));
            alRecibir([]);
          });
      },

      haySesion: function () { return !!usuario; },
      esAdmin: esAdmin,
      alCambiarSesion: function (fn) { oyentesSesion.push(fn); },

      /* Prueba la contraseña como líder y, si no corresponde, como administrador. */
      ingresar: function (clave) {
        if (!config.correoEdicion) return Promise.reject(new Error('Falta el correo de la cuenta de edición en js/config.js.'));
        return auth.signInWithEmailAndPassword(config.correoEdicion, clave).catch(function (err) {
          if (!esErrorDeClave(err) || !config.correoAdmin) throw err;
          return auth.signInWithEmailAndPassword(config.correoAdmin, clave);
        }).catch(function (err) { throw new Error(mensajeDeError(err)); });
      },

      salir: function () { return envolver(auth.signOut()); },

      crear: function (actividades) {
        var lotes = [];
        for (var i = 0; i < actividades.length; i += 450) lotes.push(actividades.slice(i, i + 450));
        return envolver(lotes.reduce(function (p, lote) {
          return p.then(function () {
            var b = db.batch();
            lote.forEach(function (a) { b.set(db.collection(COLECCION).doc(), conMarca(limpiar(a))); });
            return b.commit();
          });
        }, Promise.resolve()));
      },

      actualizar: function (id, datos) {
        return envolver(db.collection(COLECCION).doc(id).set(conMarca(limpiar(datos))));
      },

      eliminar: function (ids) {
        var b = db.batch();
        ids.forEach(function (id) { b.delete(db.collection(COLECCION).doc(id)); });
        return envolver(b.commit());
      },

      consultar: function (desde, hasta) {
        return envolver(db.collection(COLECCION)
          .where('inicio', '>=', L.sumarDias(desde, -MARGEN_DIAS))
          .where('inicio', '<=', hasta)
          .get().then(function (snap) {
            var r = [];
            snap.forEach(function (doc) { var a = doc.data(); a.id = doc.id; if ((a.fin || a.inicio) >= desde) r.push(a); });
            return r;
          }));
      },

      crearEspecial: function (datos) {
        return envolver(db.collection(COLECCION_ESPECIALES).add(conMarca(limpiarEspecial(datos))));
      },

      eliminarEspecial: function (id) {
        return envolver(db.collection(COLECCION_ESPECIALES).doc(id).delete());
      }
    };
  }

  raiz.CCDBData = {
    crear: function (config) {
      return config && config.firebase ? crearFirebase(config) : crearDemo();
    }
  };
})(window);
