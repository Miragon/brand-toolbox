// Is production of a customer page behind Netlify's password? The rule of ADR 0022 in
// the Miragon Hub (decisions 10, 22, 27 and 29): request / and /api/termine without
// the password and judge both answers together.
//
// - offen (provably open): either path answers 2xx, or /api/termine answers with the
//   function's own JSON (an object with `fehler` or `termine`), whatever the status
//   and whatever the other path answers. Only this puts up the placeholder.
// - geschuetzt: both paths answer GESCHUETZT, each read in full.
// - unklar: anything else, also on one path only: no answer (DNS, certificate,
//   refused, timeout), an answer cut off after its status (the function's JSON may
//   be behind it), a 5xx, any other 3xx or 4xx (404, 410, 429 …). The build stops,
//   and Netlify keeps the deploy that is online.
//
// An open customer page always answers 2xx on /, because every deploy has an
// index.html (bau/stand.mjs checks it). A 404 proves nothing: a site without a deploy
// may answer it with or without the password, so GESCHUETZT is never 404.
//
// While GESCHUETZT is empty the build publishes only the placeholder, open on purpose
// (PLATZHALTER in bau/ausgabe.mjs). The daily check (nachpruefen.mjs, decision 37) then
// requests the same two paths the same way and asks only whether more than the
// placeholder is to be seen (Platzhalterregel):
// - offen: / answers 2xx with a body, read in full, that does not contain the
//   placeholder (as text, so a snippet Netlify inserts before or after it changes
//   nothing; one inserted inside it fails the check, on the safe side), or with a body
//   over the size limit, which the placeholder never is; or /api/termine answers with
//   the function's own JSON, read in full, whatever the status.
// - unklar: a 2xx of / cut off for another reason (deadline, network), or any answer of
//   /api/termine cut off, the size limit included (on the safe side: the function's JSON
//   stays far below it): content may be behind it. Or a 3xx on either path whose Location
//   leads to another origin, such as the new main domain once <slug>.on.miragon.io is
//   only an alias, or <site>.netlify.app: what is shown there is not requested here.
// - ohneInhalt: anything else: the placeholder, a 3xx within the same origin or a 4xx
//   (the password), 404, 5xx, no answer (a new site without its domain, but also a
//   domain removed later: content then only under netlify.app is not seen).
//
// The answers are only judged here, never printed: a message names the address, the
// status and the class of an error, nothing of the body and not where a 3xx leads.

export { Abruf } from "./schutz/abruf.mjs";
export { Passwortregel } from "./schutz/passwortregel.mjs";
export { Platzhalterregel } from "./schutz/platzhalterregel.mjs";
