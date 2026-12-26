"use strict";
// Second fil : décode (et réduit s'il le faut) les images de Pitou sans jamais arrêter l'affichage. Une demande à la fois, dans l'ordre.
let file = Promise.resolve();
const image = (src, w, h) => { if (!w) return createImageBitmap(src); try { return createImageBitmap(src, { resizeWidth: w, resizeHeight: h, resizeQuality: "high" }).catch(() => createImageBitmap(src)); } catch (e) { return createImageBitmap(src); } };
onmessage = e => { const { id, src, w, h } = e.data; file = file.then(async () => { try { const b = await image(src, w, h); postMessage({ id, b }, [b]); } catch (x) { postMessage({ id, echec: true }); } }); };
