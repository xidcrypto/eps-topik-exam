/**
 * Runs before paint. A stuck `::view-transition` snapshot covers the real page
 * and swallows taps on named chrome (header, bottom nav). Admin and exam
 * routes, reduced motion, and any transition still up after 180ms skip it.
 */
export function viewTransitionGuardScript() {
  return `(function(){
var native=document.startViewTransition;
if(typeof native!=="function"||native.__eps)return;
function skipPath(){
  var path=location.pathname||"";
  return path==="/admin"||path.indexOf("/admin/")===0||path.indexOf("/exam/")===0;
}
function reduced(){
  try{return matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return false;}
}
function done(value){
  var settled=Promise.resolve(value);
  return {finished:settled,ready:settled,updateCallbackDone:settled,skipTransition:function(){}};
}
function immediate(callback){
  var update=typeof callback==="function"?callback:callback&&callback.update;
  try{return done(update?update():undefined);}catch(error){
    var rejected=Promise.reject(error);
    rejected.catch(function(){});
    return {finished:rejected,ready:rejected,updateCallbackDone:rejected,skipTransition:function(){}};
  }
}
function wrapped(callback){
  var existing=document.__reactViewTransition;
  if(existing&&existing.skipTransition){try{existing.skipTransition();}catch(e){}}
  if(skipPath()||reduced())return immediate(callback);
  var transition;
  try{transition=native.call(document,callback);}catch(e){return immediate(callback);}
  var timer=setTimeout(function(){try{transition.skipTransition();}catch(e){}},180);
  var finished=transition.finished;
  if(finished&&typeof finished.finally==="function")finished.finally(function(){clearTimeout(timer);});
  return transition;
}
wrapped.__eps=true;
document.startViewTransition=wrapped;
})();`;
}
