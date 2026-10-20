/**
 * Site reduce-motion preference, shared by the root layout (server) and MotionToggle (client).
 * MOTION_BOOTSTRAP runs inline in <head> so a stored "reduce" applies before first paint.
 */
export const MOTION_STORAGE_KEY = "core-motion";
export const MOTION_BOOTSTRAP = `try{if(localStorage.getItem("${MOTION_STORAGE_KEY}")==="reduce")document.documentElement.dataset.motion="reduce"}catch(e){}`;
