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

// Day/night by clock: light 07:00–18:59 local, dark the rest of the day.
export function timeOfDayDark(d=new Date()){const h=d.getHours();return h<7||h>=19;}
export function applySettings(s=loadSettings()){
 const root=document.documentElement;
 const dark=s.theme==='dark'||(s.theme==='auto'&&timeOfDayDark());
 root.classList.toggle('theme-dark',dark);
 root.classList.toggle('text-large',s.textSize==='large');
 root.classList.toggle('text-xlarge',s.textSize==='xlarge');
 root.classList.toggle('contrast-high',s.contrast==='high');
 root.classList.toggle('motion-reduced',s.motion==='reduced');
}

// Re-check the day/night boundary every minute while the user is on "Auto".
export function watchSystemTheme(){
 setInterval(()=>{const s=loadSettings();if(s.theme==='auto')applySettings(s);},60000);
}
