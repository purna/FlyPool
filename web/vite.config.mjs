import {defineConfig,loadEnv} from 'vite';
// Social crawlers need absolute HTTPS URLs. Never invent a public domain.
export default defineConfig(({mode})=>{
 const env=loadEnv(mode,process.cwd(),'');
 const configured=process.env.FLYPOOL_PUBLIC_URL||env.FLYPOOL_PUBLIC_URL;
 let publicUrl;
 if(configured){
  publicUrl=new URL(configured);
  if(publicUrl.protocol!=='https:'||publicUrl.username||publicUrl.password||publicUrl.search||publicUrl.hash)throw new Error('FLYPOOL_PUBLIC_URL must be the final public HTTPS app URL, without credentials, query or fragment.');
  if(!publicUrl.pathname.endsWith('/'))publicUrl.pathname+='/';
 }
 const escape=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
 return {base:'./',build:{target:'esnext'},plugins:[{
  name:'flypool-social-meta',
  transformIndexHtml(html){
   if(!publicUrl)return html;
   const image=escape(new URL('social/flypool-social.jpg',publicUrl).href);
   const url=escape(publicUrl.href);
   return html.replaceAll('content="./social/flypool-social.jpg"',`content="${image}"`).replace('</head>',`  <link rel="canonical" href="${url}">\n  <meta property="og:url" content="${url}">\n  <meta property="og:image:secure_url" content="${image}">\n</head>`);
  }
 }]};
});
