/**
 * What the page the server sends runs before the app has it. These are this app's alone: the Vite
 * app draws nothing until its own scripts have run, and has none of them.
 */

/** Sent on the document once the app has the page. */
export const PAGE_OWNED = 'kickoff:page-owned'

/** How long the wall's dark stage waits for the app, from when the page began to load. */
export const LATE_AFTER = 10_000

/**
 * Gives a reader whose scripts do not come the server's books. Where the gallery wall will hang, the
 * server's Rack is put away under the wall's dark stage (`WALL_BOOT`, src/lib/useWallWindow.ts), and
 * only the app can hang the wall. So when one of the page's own script files fails to load, or ten
 * seconds after the page began to load, this marks the page late (`data-app-late` on <html>), and the
 * stylesheet shows the Rack's books in the stage's own room (web/app/globals.css): nothing under or
 * over them moves, then or when a window changes size. If the app comes after all it says so
 * (`PAGE_OWNED`), which ends this, and hangs the wall in the same room, as it always does. It takes
 * the mark away in the step that hangs the wall (Shell, web/app/shell.tsx), so no empty stage is
 * painted between the books and the wall.
 *
 * It is the first script of the page's own, and still not the first to run: Next writes its script
 * files above it, and it waits for a stylesheet. A file that failed before then told nobody, and is
 * read from the browser's own record of what it asked for. Only evidence of failure counts there: a
 * status of 400 or more, or a status of 0 with nothing read. Safari keeps no status, and says that
 * nothing was read of a healthy file from its cache, so a record with no status proves nothing. A
 * file that failed there before this ran is left to the ten seconds.
 */
export const LATE_BOOT = `(function(){var h=document.documentElement,t,own=function(u){return u.indexOf(location.origin+'/_next/')===0},end=function(){clearTimeout(t);removeEventListener('error',failed,true)},late=function(){end();h.setAttribute('data-app-late','')};function failed(e){if(e.target.tagName==='SCRIPT'&&own(e.target.src))late()}addEventListener('error',failed,true);document.addEventListener('${PAGE_OWNED}',end,{once:true});t=setTimeout(late,Math.max(0,${LATE_AFTER}-performance.now()));if(performance.getEntriesByType('resource').some(function(e){return e.initiatorType==='script'&&own(e.name)&&(e.responseStatus>=400||e.responseStatus===0&&!e.decodedBodySize)}))late()})()`

/** The longest the page is kept back for a typeface, in milliseconds from when its stylesheet has come. */
export const FACES_LIMIT = 10_000

/** Families that come in late without moving a word: what they draw is in boxes of a set size. */
export const STILL_FACES = ['Inter', 'Chakra Petch', 'Kickoff Mono']

/**
 * Keeps the page back until its typefaces have come. Its HTML and its stylesheet are here well
 * before its faces, so it was painted in the faces that stand in for them, and words moved by a few
 * pixels, and a line or two wrapped, as each came. The Vite app shows nothing until its own scripts
 * have run, and by then its faces have mostly come. So from here the page is laid out unseen
 * (`data-faces` on <html>, web/app/globals.css) until the first of these:
 *
 * - each face its words are in has come or failed (`FACES_SHOW`);
 * - the app has the page (`PAGE_OWNED`). The Vite app paints at that point whatever its faces do, so
 *   a face that comes later moves here what it moves there. It is also when a page that comes back
 *   with a book open gives the book's heading the keyboard, which nothing unseen can take;
 * - `FACES_LIMIT` has passed: no face that is late or lost keeps a page from its reader for longer.
 *
 * A script that fails does not end it. The faces are still on their way then, and the words would
 * move as they came. Without scripts the page is never put away.
 *
 * `ask` names, as a font shorthand, the faces of this page's first screen that the layout does not
 * preload. They are asked for here, ahead of the many a page uses further down, and before the app
 * asks for those of the wall it hangs.
 */
export const facesHold = (ask: readonly string[]) =>
  `(function(){var h=document.documentElement,f=document.fonts;if(!f||!f.forEach)return;function show(){h.removeAttribute('data-faces')}h.setAttribute('data-faces','');setTimeout(show,${FACES_LIMIT});document.addEventListener('${PAGE_OWNED}',show,{once:true});${JSON.stringify(ask)}.forEach(function(face){f.load(face).catch(function(){})})})()`

/**
 * The end of `facesHold`, straight after the page's own HTML. Laying the page out is what asks for
 * the faces its words are in: it is shown when each of those has come or failed, but for the ones
 * that move nothing.
 */
export const FACES_SHOW = `(function(){var h=document.documentElement,come=[];if(!h.hasAttribute('data-faces'))return;h.getBoundingClientRect();document.fonts.forEach(function(face){if(face.status==='loading'&&${JSON.stringify(STILL_FACES)}.indexOf(face.family.replace(/["']/g,''))<0)come.push(face.loaded.catch(function(){}))});Promise.all(come).then(function(){h.removeAttribute('data-faces')})})()`
