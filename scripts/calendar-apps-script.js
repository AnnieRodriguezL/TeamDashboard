/**
 * Google Apps Script: devuelve las reuniones de un día de TU calendario como JSON.
 * Se ejecuta con tu propia cuenta, sin necesidad de administrar Google Workspace.
 *
 * Instalación:
 *   1. https://script.google.com → Nuevo proyecto → borra lo que haya y pega este archivo.
 *   2. Cambia TOKEN por el valor de GOOGLE_CALENDAR_SCRIPT_TOKEN del .env de la app.
 *   3. Implementar → Nueva implementación → tipo "Aplicación web":
 *        - Ejecutar como: Yo
 *        - Quién tiene acceso: Cualquier usuario (o "Cualquier usuario de Linktic": la app lo consulta
 *          desde el navegador, donde ya tienes la sesión iniciada)
 *      Autoriza el acceso a tu calendario cuando lo pida.
 *   4. Copia la URL de la aplicación web (termina en /exec) en GOOGLE_CALENDAR_SCRIPT_URL del .env.
 *
 *   5. Para mencionar personas en Google Chat: en el editor, Servicios (+) → "People API" → Añadir,
 *      y vuelve a implementar (Gestionar implementaciones → editar → Nueva versión).
 *
 * Prueba: abre en el navegador  <URL>/exec?token=<TOKEN>&date=2026-11-23
 *         y para personas            <URL>/exec?token=<TOKEN>&action=people&q=junior
 */
const TOKEN = 'PEGA_AQUI_EL_TOKEN_DEL_ENV';
const TZ_OFFSET = '-05:00'; // Colombia (sin horario de verano)

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.token !== TOKEN) return json({ error: 'No autorizado' }, p.callback);
  if (p.action === 'people') return json(searchPeople(p.q || ''), p.callback);

  const date = p.date || Utilities.formatDate(new Date(), 'America/Bogota', 'yyyy-MM-dd');
  const start = new Date(date + 'T00:00:00' + TZ_OFFSET);
  const end = new Date(date + 'T23:59:59' + TZ_OFFSET);

  const events = CalendarApp.getDefaultCalendar()
    .getEvents(start, end)
    .filter(function (ev) { return !ev.isAllDayEvent(); })
    .filter(function (ev) { return ev.getMyStatus() !== CalendarApp.GuestStatus.NO; }) // rechazadas
    .map(function (ev) {
      return {
        id: ev.getId(),
        title: ev.getTitle(),
        start: ev.getStartTime().toISOString(),
        end: ev.getEndTime().toISOString(),
      };
    });

  return json({ date: date, events: events }, p.callback);
}

/**
 * Busca personas del directorio de la empresa (nombre o email) para mencionarlas en Google Chat.
 * El id devuelto es el que usa Chat en las menciones: <users/ID>.
 * Requiere el servicio avanzado "People API" (Editor → Servicios → + → People API / "Peopleapi").
 */
function searchPeople(q) {
  q = String(q || 'jose.gomez'); // al ejecutarla desde el editor llega sin texto
  if (q.length < 2) return { people: [], source: 'none' };
  // El servicio puede llamarse "People" o "Peopleapi" según cómo se añadió.
  var P = typeof People !== 'undefined' ? People : (typeof Peopleapi !== 'undefined' ? Peopleapi : null);
  if (!P) return { error: 'Falta el servicio People API en el script (Servicios + → Peopleapi → Añadir y reimplementar)' };

  const tried = [];
  // 1) Directorio de la empresa
  try {
    const r = P.People.searchDirectoryPeople({
      query: q,
      readMask: 'names,emailAddresses',
      sources: ['DIRECTORY_SOURCE_TYPE_DOMAIN_PROFILE'],
      pageSize: 8,
    });
    const people = (r.people || []).map(fromDirectory).filter(function (x) { return x.id; });
    if (people.length) return { people: people, source: 'directorio' };
    tried.push('directorio: sin resultados');
  } catch (err) {
    tried.push('directorio: ' + err.message);
  }

  // 2) "Otros contactos" (personas con las que te has escrito) y 3) tus contactos.
  //    El id de Chat sale de la fuente PROFILE del contacto.
  const searches = [
    ['otros contactos', function () {
      return P.OtherContacts.search({ query: q, readMask: 'names,emailAddresses,metadata', pageSize: 10 });
    }],
    ['contactos', function () {
      return P.People.searchContacts({ query: q, readMask: 'names,emailAddresses,metadata', pageSize: 10 });
    }],
  ];
  for (var i = 0; i < searches.length; i++) {
    try {
      const res = searches[i][1]();
      const people = (res.results || []).map(function (r) { return fromContact(r.person); })
        .filter(function (x) { return x.id; });
      if (people.length) return { people: people, source: searches[i][0] };
      tried.push(searches[i][0] + ': sin resultados');
    } catch (err) {
      tried.push(searches[i][0] + ': ' + err.message);
    }
  }
  return { people: [], source: 'ninguna', tried: tried };
}

/** Ejecútala desde el editor (▶ Ejecutar) para autorizar permisos y ver el resultado en el registro. */
function probarBusqueda() {
  Logger.log(JSON.stringify(searchPeople('jose.gomez'), null, 2));
}

function fromDirectory(x) {
  return {
    id: String(x.resourceName || '').replace('people/', ''),
    name: x.names && x.names[0] ? x.names[0].displayName : '',
    email: x.emailAddresses && x.emailAddresses[0] ? x.emailAddresses[0].value : '',
  };
}

function fromContact(p) {
  const sources = (p && p.metadata && p.metadata.sources) || [];
  const profile = sources.filter(function (s) { return s.type === 'PROFILE'; })[0];
  return {
    id: profile ? String(profile.id) : '',
    name: p.names && p.names[0] ? p.names[0].displayName : '',
    email: p.emailAddresses && p.emailAddresses[0] ? p.emailAddresses[0].value : '',
  };
}

/**
 * Con ?callback=fn responde JSONP (fn({...})): así la página lo carga desde el navegador, que ya tiene la
 * sesión de Linktic. Sin callback responde JSON normal.
 */
function json(o, callback) {
  if (callback && /^[A-Za-z_$][\w$.]*$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + JSON.stringify(o) + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
