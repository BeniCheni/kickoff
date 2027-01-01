/**
 * What the page the server sends runs before the app has it. These are this app's alone: the Vite
 * app draws nothing until its own scripts have run, and has none of them.
 */

/** Sent on the document once the app has the page. */
export const PAGE_OWNED = 'kickoff:page-owned'

/** How long the wall's dark stage waits for the app, from when the page began to load. */
export const LATE_AFTER = 10_000

/**
 * Gives the Rack back to a reader whose scripts do not come. Where the gallery wall will hang, the
 * server's Rack is put away under the wall's dark stage (`WALL_BOOT`, src/lib/useWallWindow.ts),
 * and only the app can hang the wall. So when one of the page's own script files fails to load, or
 * ten seconds after the page began to load, this marks the page late (`data-app-late` on <html>)
 * and takes the stage off the Rack. `WALL_BOOT` reads the mark, so a stage is not put up after it,
 * nor by a window that changes size. If the app comes after all it says so (`PAGE_OWNED`), the mark
 * goes, and the app hangs the wall as it always does.
 *
 * It is the first script of the page's own, and still not the first to run: Next writes its script
 * files above it, and it waits for a stylesheet. A file that failed before then told nobody, and
 * is read from the browser's own record of what it asked for.
 */
export const LATE_BOOT = `(function(){var h=document.documentElement,t,own=function(u){return u.indexOf(location.origin+'/_next/')===0},end=function(){clearTimeout(t);removeEventListener('error',failed,true)},late=function(){end();h.setAttribute('data-app-late','');var r=document.querySelector('.poster-rack[data-wall]');if(r)r.removeAttribute('data-wall')};function failed(e){if(e.target.tagName==='SCRIPT'&&own(e.target.src))late()}addEventListener('error',failed,true);document.addEventListener('${PAGE_OWNED}',function(){end();h.removeAttribute('data-app-late')},{once:true});t=setTimeout(late,Math.max(0,${LATE_AFTER}-performance.now()));if(performance.getEntriesByType('resource').some(function(e){return e.initiatorType==='script'&&own(e.name)&&(e.responseStatus>=400||!e.decodedBodySize)}))late()})()`
