/**
 * Runs before paint. Admin and exam navigations, and reduced-motion browsers,
 * must not start a View Transition: a stuck `::view-transition` snapshot covers
 * the real page. Other transitions are skipped if they are still up after 400ms.
 */
export function viewTransitionGuardScript() {
  return `(function(){var native=document.startViewTransition;if(typeof native!=="function"||native.__eps)return;function skipPath(){var path=location.pathname||"";return path==="/admin"||path.indexOf("/admin/")===0||path.indexOf("/exam/")===0;}function reduced(){try{return matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return false;}}function immediate(callback){var update=typeof callback==="function"?callback:callback&&callback.update;try{if(update)update();}catch(error){var rejected=Promise.reject(error);rejected.catch(function(){});return {finished:rejected,ready:rejected,updateCallbackDone:rejected,skipTransition:function(){}};}var done=Promise.resolve();return {finished:done,ready:done,updateCallbackDone:done,skipTransition:function(){}};}function wrapped(callback){if(skipPath()||reduced())return immediate(callback);var transition=native.call(document,callback);var timer=setTimeout(function(){try{transition.skipTransition();}catch(e){}},400);var finished=transition.finished;if(finished&&typeof finished.finally==="function")finished.finally(function(){clearTimeout(timer);});return transition;}wrapped.__eps=true;document.startViewTransition=wrapped;})();`;
}
