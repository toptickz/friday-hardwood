const mascotArt={
 Wildcats:'<path d="M13 26 L12 11 24 19 Q30 16 36 19 L48 11 47 27 Q51 39 39 48 L30 53 21 48 Q9 39 13 26Z"/><path d="M17 28 L25 30 21 33Z M43 28 L35 30 39 33Z M26 40 L34 40 30 44Z" fill="var(--ink)"/><path d="M13 35 L21 38 M47 35 L39 38 M22 22 L26 26 M38 22 L34 26" fill="none" stroke="var(--ink)" stroke-width="2"/>',
 Tigers:'<path d="M13 26 L12 13 23 18 Q30 15 37 18 L48 13 47 27 Q50 39 39 48 L30 53 20 48 Q10 39 13 26Z"/><path d="M21 19 L25 27 27 18 M29 17 L30 27 34 18 M13 27 L22 32 13 31 M47 27 L38 32 47 31 M19 36 L24 38 17 40 M41 36 L36 38 43 40 M26 41 L34 41 30 45" fill="var(--ink)"/>',
 Wolves:'<path d="M12 26 L13 8 25 20 35 20 47 8 48 28 52 36 41 42 30 54 19 42 8 36Z"/><path d="M16 28 L25 31 20 34Z M44 28 L35 31 40 34Z M25 42 L35 42 30 48Z" fill="var(--ink)"/>',
 Falcons:'<path d="M5 18 Q17 23 29 26 Q36 16 47 22 L55 28 48 31 44 43 30 51 34 37 Q20 39 7 31 L19 31 4 25 18 28Z"/><path d="M37 25 L45 25 40 29Z M15 28 L30 34 19 33" fill="var(--ink)"/>',
 Eagles:'<path d="M8 19 L25 24 Q29 15 42 18 L51 23 56 30 47 30 46 39 36 50 24 47 29 35 14 34 5 27 19 30Z"/><path d="M36 24 L44 24 39 28Z M45 30 L51 29 46 34Z" fill="var(--ink)"/>',
 Bears:'<path d="M14 25 Q5 18 15 13 Q21 11 24 18 Q30 16 36 18 Q40 11 46 13 Q55 18 46 25 Q53 37 44 46 L36 52 24 52 15 46 Q8 37 14 25Z"/><path d="M17 28 L25 30 21 33Z M43 28 L35 30 39 33Z M24 39 Q30 35 36 39 L33 45 27 45Z" fill="var(--ink)"/>',
 Panthers:'<path d="M12 25 L10 13 24 19 Q30 16 36 19 L50 13 48 26 Q52 38 42 46 L30 53 18 46 Q8 38 12 25Z"/><path d="M15 28 L25 30 20 34Z M45 28 L35 30 40 34Z M25 40 L35 40 30 45Z" fill="var(--ink)"/>',
 Hawks:'<path d="M4 15 L25 24 Q33 16 44 21 L56 29 46 31 40 43 25 51 30 37 Q15 38 5 27 L18 30 3 22 21 27Z"/><path d="M37 24 L44 24 39 28Z M14 28 L27 32 18 33" fill="var(--ink)"/>',
 Knights:'<path d="M13 27 Q15 10 31 9 L39 15 45 26 51 30 46 35 44 46 30 54 17 44Z"/><path d="M14 24 L43 24 46 29 21 30Z M24 34 L42 33 40 37 24 38Z M25 41 L39 40 36 44 27 45Z" fill="var(--ink)"/><path d="M27 9 Q23 3 14 6 L19 14Z"/>',
 Bulls:'<path d="M17 25 Q6 21 5 10 Q14 19 23 19 L30 16 37 19 Q46 19 55 10 Q54 21 43 25 L45 36 37 50 23 50 15 36Z"/><path d="M18 29 L26 31 21 34Z M42 29 L34 31 39 34Z M23 40 L37 40 34 45 26 45Z" fill="var(--ink)"/>'
};
function placeArt(name){let n=name.toLowerCase(),parts=[];
if(/lake|bay|shore|beach|river|creek|port|water/.test(n))parts.push('<path d="M3 43 Q10 38 17 43 T31 43 T45 43 T59 43 M3 49 Q10 44 17 49 T31 49 T45 49 T59 49" fill="none" stroke="currentColor" stroke-width="2"/>');
if(/park|grove|pine|cedar|wood|forest|oak|maple|elm/.test(n))parts.push('<path d="M7 44 V51 M3 43 L7 35 4 36 8 27 12 36 10 35 15 43Z M49 44 V51 M43 43 L49 33 45 34 49 26 53 34 50 33 56 43Z"/>');
if(/ridge|hill|valley|canyon|summit|mount|stone/.test(n))parts.push('<path d="M2 49 L14 34 22 44 36 28 58 49Z"/>');
return parts.join("")}
logo=function(id,size=50){let s=schools[id],c=s.colors||palette[0],letters=s.name.split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase(),art=mascotArt[s.mascot]||mascotArt.Wildcats,place=placeArt(s.name);return '<svg class="schoolLogo" width="'+size+'" height="'+size+'" viewBox="0 0 60 60" role="img" aria-label="'+esc(s.name+" "+s.mascot+" logo")+'" style="--ink:'+c[0]+';color:'+c[1]+'"><path d="M4 7 L30 2 56 7 55 35 Q51 49 30 58 Q9 49 5 35Z" fill="'+c[0]+'" stroke="'+c[1]+'" stroke-width="2.5"/><g fill="'+c[1]+'" opacity=".65">'+place+'</g><g fill="'+c[1]+'" transform="'+(place?'translate(6 1) scale(.8)':'translate(4 1) scale(.87)')+'">'+art+'</g><path d="M13 49 L47 49 43 56 17 56Z" fill="'+c[0]+'"/><text x="30" y="55" text-anchor="middle" font-size="7" font-weight="900" fill="'+c[1]+'">'+esc(letters)+'</text></svg>'};
render();
