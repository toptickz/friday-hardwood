const navIconMap={"Overview":"layout-dashboard","Roster":"users","Player Database":"users","Tryouts":"clipboard-list","Schedule":"calendar-days","Schedules and Results":"calendar-days","Trophy room":"trophy","Honors":"medal","All-Star Weekend":"medal","News":"newspaper","Training":"dumbbell","College offers":"graduation-cap","Schools and Academies":"building-2","Coach Database":"users","Coach office":"clipboard-list","Team polls":"chart-no-axes-column","All-Time Record Book":"book-open","Hall of Fame":"landmark","League Settings":"settings","Soundtrack":"music","Championship brackets":"trophy","Tournament archives":"calendar-days","Playbook":"clipboard-list","Live game":"volleyball"};
function decorateNavigation(){for(let b of document.querySelectorAll("nav button")){let name=navIconMap[b.textContent.trim()];if(name&&lucideIcons[name]&&!b.querySelector(".navicon"))b.insertAdjacentHTML("afterbegin",'<span class="navicon" aria-hidden="true">'+lucideIcons[name]+'</span>')}}
const iconRender=render;
render=function(){iconRender();decorateNavigation()};
pages.push("Credits");
const creditBody=body;
body=function(){if(page==="Credits")return '<h1>Credits</h1><section class="card"><h2>Interface icons</h2><p>Lucide Icons and Contributors · ISC License</p><p><a href="https://github.com/lucide-icons/lucide" target="_blank" rel="noopener">Lucide on GitHub</a> · <a href="LUCIDE-LICENSE.txt">License</a></p></section>';return creditBody()};
render();
