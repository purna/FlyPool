// Device-local appearance & accessibility preferences (work signed in or out).
const KEY='skypool-settings-v1';
const defaults={theme:'auto',textSize:'normal',contrast:'normal',motion:'full'};

export function loadSettings(){
 try{const s=JSON.parse(localStorage.getItem(KEY));return {...defaults,...(s&&typeof s==='object'?s:{})}}
 catch{return {...defaults}}
}

export function saveSettings(partial){
 const s={...loadSettings(),...partial};
 try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}
 return s;
}

const hasMedia=typeof matchMedia==='function';
export function applySettings(s=loadSettings()){
 const root=document.documentElement;
 const dark=s.theme==='dark'||(s.theme==='auto'&&hasMedia&&matchMedia('(prefers-color-scheme: dark)').matches);
 root.classList.toggle('theme-dark',dark);
 root.classList.toggle('text-large',s.textSize==='large');
 root.classList.toggle('text-xlarge',s.textSize==='xlarge');
 root.classList.toggle('contrast-high',s.contrast==='high');
 root.classList.toggle('motion-reduced',s.motion==='reduced');
}

// Re-apply when the OS theme flips while the user is on "Auto".
export function watchSystemTheme(){
 if(!hasMedia)return;
 matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{
  const s=loadSettings();
  if(s.theme==='auto')applySettings(s);
 });
}
