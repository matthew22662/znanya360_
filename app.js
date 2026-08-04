const allLessons=[...lessons,...(typeof extraLessons!=='undefined'?extraLessons:[])];
const curriculumAll=JSON.parse(JSON.stringify(curriculum));
if(typeof extraCurriculum!=='undefined'){
  Object.entries(extraCurriculum).forEach(([grade,subjects])=>{
    curriculumAll[grade]??={};
    Object.entries(subjects).forEach(([subject,topics])=>{
      curriculumAll[grade][subject]=[...(curriculumAll[grade][subject]||[]),...topics];
    });
  });
}

const state={grade:'Все',subject:'Все',query:'',show:12,favOnly:false};
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug=s=>String(s).toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/gi,' ').trim();
const sentences=s=>String(s||'').split(/(?<=[.!?])\s+/).map(x=>x.trim()).filter(Boolean);

const subjectMeta={
  'Русский язык':['#ef6b73','Аа'],'Литература':['#b75ad8','📖'],'Литературное чтение':['#b75ad8','📖'],
  'Математика':['#4b8cef','∑'],'Алгебра':['#4b8cef','x²'],'Алгебра и начала анализа':['#4b8cef','ƒ'],'Геометрия':['#35a7c8','△'],'Вероятность и статистика':['#3389bf','P'],
  'Физика':['#f0a82f','⚡'],'Химия':['#27ad93','⚗'],'Биология':['#45a85b','🧬'],'География':['#268cb2','◎'],
  'История':['#cb7040','⌛'],'Обществознание':['#8b67d8','§'],'Информатика':['#555ed9','</>'],'Окружающий мир':['#4ca86e','🌿'],
  'Английский язык':['#db5466','EN'],'Иностранный язык':['#db5466','EN'],'ОБЗР':['#d7654b','✚'],'Труд (технология)':['#8b7257','⚙'],
  'Музыка':['#c1539d','♫'],'Изобразительное искусство':['#e1843f','✎'],'Физическая культура':['#3b9b71','🏃'],
  'Живой счёт':['#2bb69c','🧮'],'Финансовая грамотность':['#d69a23','₽'],'Логика и критическое мышление':['#7d5ce2','◇'],
  'Проектная лаборатория':['#e46168','⚗'],'Медиаграмотность':['#3988dd','◉']
};
function meta(subject){return subjectMeta[subject]||['#7657ff','✦']}

function init(){
  $('#lessonCount').textContent=allLessons.length.toLocaleString('ru-RU');
  $('#taskCount').textContent=allLessons.reduce((n,l)=>n+(l.tasks?.length||0),0).toLocaleString('ru-RU');
  if($('#subjectCount')) $('#subjectCount').textContent=new Set(allLessons.map(x=>x.subject)).size;
  $('#gradeSelect').innerHTML='<option>Все классы</option>'+Object.keys(curriculumAll).sort((a,b)=>a-b).map(g=>`<option value="${g}">${g} класс</option>`).join('');
  updateSubjects();render();renderExams('ВПР');updateProgress();initAssistants();
}

function updateSubjects(){
  const g=$('#gradeSelect').value;
  const subs=g&&g!=='Все классы'?Object.keys(curriculumAll[g]||{}):[...new Set(allLessons.map(x=>x.subject))].sort((a,b)=>a.localeCompare(b,'ru'));
  $('#subjectSelect').innerHTML='<option>Все предметы</option>'+subs.map(s=>`<option>${esc(s)}</option>`).join('');
}
function filtered(){
  return allLessons.filter(l=>(state.grade==='Все'||l.grade===state.grade)&&(state.subject==='Все'||l.subject===state.subject)&&
    (!state.query||slug(`${l.topic} ${l.subject} ${l.intro} ${l.deep} ${(l.terms||[]).map(x=>x.term).join(' ')}`).includes(state.query))&&
    (!state.favOnly||favorites().includes(l.id)));
}
function render(){
  const arr=filtered();
  $('#catalogMeta').textContent=`Найдено ${arr.length} уроков`;
  $('#lessonGrid').innerHTML=arr.slice(0,state.show).map(card).join('');
  $('#moreBtn').style.display=arr.length>state.show?'block':'none';
}
function card(l){
  const fav=favorites().includes(l.id); const [color,icon]=meta(l.subject);
  return `<article class="lessonCard" data-id="${l.id}" style="--subject:${color}"><button class="favBtn" data-fav="${l.id}" aria-label="Избранное">${fav?'★':'☆'}</button><span class="tag">${l.grade} класс · ${esc(l.subject)}</span><span class="subjectIcon">${icon}</span><h3>${esc(l.topic)}</h3><p>${esc((l.intro||'').slice(0,185))}${(l.intro||'').length>185?'…':''}</p><small>${esc(l.exam)} · большая глава · ${(l.tasks||[]).length} заданий</small></article>`;
}

function subjectFamily(subject){
  if(/Матем|Алгеб|Геометр|Вероят|Живой счёт|Финанс/.test(subject)) return 'math';
  if(/Физик/.test(subject)) return 'physics';
  if(/Хими/.test(subject)) return 'chem';
  if(/Биолог|Окружающий/.test(subject)) return 'bio';
  if(/Истор/.test(subject)) return 'history';
  if(/Географ/.test(subject)) return 'geo';
  if(/Русский|Литератур|Англий|Иностран/.test(subject)) return 'language';
  if(/Информат|Медиа/.test(subject)) return 'it';
  return 'concept';
}
function lessonIllustration(l){
  const family=subjectFamily(l.subject), [color]=meta(l.subject), title=esc(l.topic.slice(0,34));
  const term1=esc(l.terms?.[0]?.term||l.subject),term2=esc(l.terms?.[1]?.term||'практика'),term3=esc(l.terms?.[2]?.term||'вывод');
  const start=`<svg viewBox="0 0 900 390" role="img" aria-label="Иллюстрация к теме ${title}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${color}"/><stop offset="1" stop-color="#171a31"/></linearGradient><filter id="s"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-opacity=".22"/></filter></defs><rect width="900" height="390" rx="34" fill="url(#g)"/><circle cx="770" cy="74" r="120" fill="white" opacity=".07"/><circle cx="90" cy="340" r="155" fill="white" opacity=".05"/><text x="54" y="62" fill="white" opacity=".72" font-size="18" font-family="Arial">${esc(l.subject)} · ${l.grade} класс</text><text x="54" y="112" fill="white" font-size="38" font-weight="800" font-family="Arial">${title}</text>`;
  let body='';
  if(family==='physics') body=`<g transform="translate(90 175)" stroke="white" stroke-width="7" fill="none" stroke-linecap="round"><path d="M0 60H105M105 30v60M125 30v60M125 60h110"/><path d="M235 60h40l12-24 24 48 24-48 24 48 24-24h58"/><path d="M401 60h70v100H0V60" opacity=".75"/><circle cx="40" cy="160" r="10" fill="white"/><circle cx="430" cy="160" r="10" fill="white"/></g><g fill="white" font-family="Arial"><text x="560" y="190" font-size="24" font-weight="700">Наблюдение</text><text x="560" y="226" font-size="18" opacity=".78">${term1}</text><text x="560" y="263" font-size="24" font-weight="700">Связь величин</text><text x="560" y="299" font-size="18" opacity=".78">${term2}</text></g>`;
  else if(family==='chem') body=`<g filter="url(#s)" stroke="white" stroke-width="4"><circle cx="245" cy="236" r="55" fill="white" opacity=".2"/><circle cx="390" cy="190" r="42" fill="white" opacity=".27"/><circle cx="486" cy="270" r="48" fill="white" opacity=".17"/><line x1="295" y1="217" x2="348" y2="201"/><line x1="423" y1="216" x2="456" y2="246"/></g><g fill="white" font-family="Arial" text-anchor="middle"><text x="245" y="244" font-size="18">${term1.slice(0,12)}</text><text x="390" y="197" font-size="16">${term2.slice(0,10)}</text><text x="486" y="277" font-size="16">${term3.slice(0,10)}</text></g><text x="610" y="220" fill="white" font-size="25" font-weight="700" font-family="Arial">Частицы → связи → свойства</text><text x="610" y="258" fill="white" opacity=".75" font-size="17" font-family="Arial">Смотри на состав, строение и превращения</text>`;
  else if(family==='bio') body=`<g transform="translate(125 155)" filter="url(#s)"><path d="M95 10c85 0 135 47 135 104 0 63-57 112-140 112C28 226 0 177 0 121 0 56 35 10 95 10Z" fill="white" opacity=".18" stroke="white" stroke-width="4"/><circle cx="108" cy="116" r="38" fill="white" opacity=".34"/><path d="M42 74q42 20 22 57M155 54q-26 30-6 65M155 165q-36-12-58 22" stroke="white" stroke-width="5" fill="none" opacity=".8"/></g><g fill="white" font-family="Arial"><text x="440" y="192" font-size="23" font-weight="700">Строение</text><text x="440" y="222" opacity=".78">${term1}</text><text x="620" y="192" font-size="23" font-weight="700">Функция</text><text x="620" y="222" opacity=".78">${term2}</text><text x="440" y="278" font-size="23" font-weight="700">Связь</text><text x="440" y="308" opacity=".78">${term3}</text></g>`;
  else if(family==='history'){
    const yrs=(l.intro+' '+l.deep).match(/\b(1[0-9]{3}|20[0-9]{2})\b/g)||[]; const a=yrs[0]||'начало',b=yrs[1]||'развитие',c=yrs[2]||'итог';
    body=`<line x1="120" y1="245" x2="760" y2="245" stroke="white" stroke-width="5" opacity=".75"/><g fill="white" font-family="Arial" text-anchor="middle"><circle cx="190" cy="245" r="15"/><circle cx="440" cy="245" r="15"/><circle cx="690" cy="245" r="15"/><text x="190" y="210" font-size="22" font-weight="700">${a}</text><text x="440" y="210" font-size="22" font-weight="700">${b}</text><text x="690" y="210" font-size="22" font-weight="700">${c}</text><text x="190" y="288" opacity=".8">причины</text><text x="440" y="288" opacity=".8">события</text><text x="690" y="288" opacity=".8">последствия</text></g>`;
  } else if(family==='geo') body=`<g transform="translate(110 150)" stroke="white" fill="none"><circle cx="120" cy="105" r="100" stroke-width="5"/><ellipse cx="120" cy="105" rx="43" ry="100" stroke-width="3" opacity=".7"/><path d="M22 78h196M22 132h196" stroke-width="3" opacity=".7"/><path d="M70 45q35 12 22 42t42 20q40-5 47 28" stroke-width="8" opacity=".75"/></g><g fill="white" font-family="Arial"><text x="430" y="190" font-size="25" font-weight="700">Где?</text><text x="430" y="224" opacity=".8">пространство и положение</text><text x="430" y="267" font-size="25" font-weight="700">Почему?</text><text x="430" y="301" opacity=".8">природные и общественные связи</text></g>`;
  else if(family==='language') body=`<g font-family="Arial"><rect x="90" y="170" width="710" height="120" rx="24" fill="white" opacity=".12"/><text x="125" y="220" fill="white" font-size="28" font-weight="700">${term1}</text><path d="M125 240h180" stroke="white" stroke-width="5"/><text x="350" y="220" fill="white" font-size="28" font-weight="700">${term2}</text><path d="M350 240h180" stroke="white" stroke-width="5"/><text x="570" y="220" fill="white" font-size="28" font-weight="700">${term3}</text><path d="M570 240h180" stroke="white" stroke-width="5"/><text x="125" y="274" fill="white" opacity=".72" font-size="16">форма</text><text x="350" y="274" fill="white" opacity=".72" font-size="16">значение</text><text x="570" y="274" fill="white" opacity=".72" font-size="16">употребление</text></g>`;
  else if(family==='it') body=`<g stroke="white" stroke-width="4" fill="white" font-family="Arial"><rect x="105" y="172" width="180" height="105" rx="18" fill-opacity=".15"/><rect x="360" y="172" width="180" height="105" rx="18" fill-opacity=".15"/><rect x="615" y="172" width="180" height="105" rx="18" fill-opacity=".15"/><path d="M285 224h75M540 224h75" fill="none"/><path d="m342 212 18 12-18 12M597 212l18 12-18 12" fill="none"/><text x="195" y="232" text-anchor="middle" font-size="18">${term1.slice(0,15)}</text><text x="450" y="232" text-anchor="middle" font-size="18">${term2.slice(0,15)}</text><text x="705" y="232" text-anchor="middle" font-size="18">${term3.slice(0,15)}</text></g>`;
  else body=`<g font-family="Arial" text-anchor="middle"><circle cx="450" cy="230" r="72" fill="white" opacity=".25"/><circle cx="205" cy="230" r="54" fill="white" opacity=".14"/><circle cx="695" cy="230" r="54" fill="white" opacity=".14"/><path d="M260 230h118M522 230h118" stroke="white" stroke-width="5"/><text x="205" y="237" fill="white" font-size="17">${term1.slice(0,13)}</text><text x="450" y="237" fill="white" font-size="19" font-weight="700">${term2.slice(0,13)}</text><text x="695" y="237" fill="white" font-size="17">${term3.slice(0,13)}</text></g>`;
  return start+body+'</svg>';
}

function conceptMap(l){
  const [color]=meta(l.subject); const terms=(l.terms||[]).slice(0,6);
  const nodes=terms.map((item,i)=>{const ang=(Math.PI*2*i/Math.max(terms.length,1))-Math.PI/2; const px=450+270*Math.cos(ang),py=220+135*Math.sin(ang);return {x:px,y:py,data:item}});
  const lines=nodes.map(n=>`<line x1="450" y1="220" x2="${n.x}" y2="${n.y}"/>`).join('');
  const circles=nodes.map(n=>`<g><circle cx="${n.x}" cy="${n.y}" r="55"/><text x="${n.x}" y="${n.y-4}" text-anchor="middle">${esc(n.data.term.slice(0,17))}</text><text x="${n.x}" y="${n.y+17}" text-anchor="middle" class="small">${esc(n.data.definition.slice(0,24))}</text></g>`).join('');
  return `<svg class="conceptSvg" viewBox="0 0 900 440" xmlns="http://www.w3.org/2000/svg"><rect width="900" height="440" rx="28" fill="color-mix(in srgb, ${color} 8%, transparent)"/><g stroke="${color}" stroke-width="3" opacity=".36">${lines}</g><g fill="var(--card)" stroke="${color}" stroke-width="3" font-family="Arial" font-size="14">${circles}<circle cx="450" cy="220" r="78" fill="${color}"/><text x="450" y="214" text-anchor="middle" fill="white" stroke="none" font-size="18" font-weight="700">${esc(l.topic.slice(0,22))}</text><text x="450" y="239" text-anchor="middle" fill="white" stroke="none" font-size="12">карта понятий</text></g></svg>`;
}

function theoryParagraphs(l){
  const rules=l.formulas||[], terms=l.terms||[]; const family=subjectFamily(l.subject);
  const intro=`Тема «${esc(l.topic)}» изучается не как набор отдельных фраз, а как система взаимосвязанных понятий. ${esc(l.intro)} В этой главе важно не только запомнить определение, но и увидеть, из каких признаков, условий или величин складывается правило и в какой последовательности его применять.`;
  const deep=`Основная логика темы такова: ${esc(l.deep)} Каждое утверждение нужно читать вместе с его условиями. Если условие изменяется, результат или способ рассуждения тоже может измениться. Поэтому сначала определяют, какие данные известны, затем выбирают подходящее правило и только после этого выполняют действие или формулируют вывод.`;
  const termText=terms.length?`Опорные понятия главы — ${terms.map(x=>`«${esc(x.term)}»`).join(', ')}. ${terms.map(x=>`${esc(x.term)} означает ${esc(x.definition)}`).join('. ')}. Эти термины нельзя заменять приблизительными бытовыми словами: точность языка помогает не смешивать близкие, но разные явления.`:'';
  const familyText={
    math:`В математическом рассуждении удобно отделять условие, математическую модель, вычисления и проверку. Запись должна показывать не только ответ, но и переходы между шагами. После получения результата его сопоставляют с исходным условием и оценивают, возможен ли он по смыслу.`,
    physics:`В физике сначала выделяют явление и участвующие величины, записывают единицы СИ, затем устанавливают связь между величинами. Числовой ответ без единицы неполон, а формула без объяснения условий применимости может привести к ошибке.`,
    chem:`В химии рассматривают состав, строение, свойства и превращения вещества. Уравнение или схема должны сопровождаться смысловым объяснением: какие частицы участвуют, что меняется и какие признаки позволяют подтвердить результат.`,
    bio:`В биологии особенно важна связь строения и функции. Объект рассматривают на своём уровне организации, затем связывают его части с процессами и ролью в целостной системе.`,
    history:`В истории событие раскрывают через причины, участников, ход, даты, результаты и последствия. Дата без контекста мало что объясняет, поэтому хронологию связывают с изменениями в обществе и решениями людей.`,
    geo:`В географии объект описывают через положение, природные условия, процессы, ресурсы и деятельность человека. Карта и схема помогают увидеть пространственные связи, которые трудно заметить в одном тексте.`,
    language:`В языке явление рассматривают одновременно со стороны значения, формы и роли в речи. Правило закрепляют разбором примеров, а затем проверяют на собственных предложениях и пограничных случаях.`,
    it:`В информатике понятие раскрывают через данные, алгоритм, исполнителя и результат. Важно понимать, какие входные данные допустимы, как устроена последовательность действий и как проверить корректность результата.`,
    concept:`Надёжное понимание возникает, когда ученик умеет дать определение, привести пример, сравнить с близким понятием и применить знание в новой ситуации.`
  }[family];
  const rulesText=rules.length?`Ключевые положения главы: ${rules.map(x=>esc(x)).join(' ')} Их следует использовать как опорный каркас: сначала определить, какое положение относится к условию, затем объяснить выбор и выполнить применение.`:'';
  return [intro,deep,termText,familyText,rulesText].filter(Boolean);
}
function algorithmSteps(l){
  const rules=l.formulas||[]; const terms=l.terms||[];
  const base=[
    `Прочитай условие или вопрос и точно сформулируй, что требуется узнать по теме «${esc(l.topic)}».`,
    `Выдели данные, признаки, даты, величины или языковые конструкции, которые относятся к этой теме.`,
    terms.length?`Сопоставь условие с опорными понятиями: ${terms.slice(0,4).map(x=>esc(x.term)).join(', ')}.`:`Назови ключевые понятия и их признаки.`,
    rules.length?`Выбери правило или положение: ${esc(rules[0])}`:`Выбери подходящий способ анализа.`,
    `Выполни рассуждение по шагам, не пропуская обоснование переходов.`,
    `Проверь результат по исходному условию и сформулируй полный ответ.`
  ];
  return base;
}
function realWorld(l){
  const family=subjectFamily(l.subject);
  const text={
    math:`Тема встречается в расчётах, измерениях, финансовых решениях, программировании и анализе данных. Даже когда задача учебная, тот же способ мышления помогает переводить реальную ситуацию на язык чисел и зависимостей.`,
    physics:`Понимание темы помогает объяснять работу техники и природные процессы, оценивать безопасность и выбирать разумные параметры устройств.`,
    chem:`Знания по теме нужны для понимания материалов, пищи, лекарств, бытовых веществ и технологических процессов.`,
    bio:`Тема связана со здоровьем, окружающей средой, сельским хозяйством и современными биотехнологиями.`,
    history:`Исторический материал помогает видеть происхождение современных институтов, границ, конфликтов и общественных идей.`,
    geo:`Тема помогает читать карты, понимать различия регионов, оценивать природные риски и хозяйственные связи.`,
    language:`Навык нужен в письменной и устной речи: он делает формулировки точнее, текст понятнее, а аргументацию убедительнее.`,
    it:`Тема применяется при создании программ, сайтов, моделей, автоматизации и безопасной работе с информацией.`,
    concept:`Практический смысл темы раскрывается в ситуациях выбора, общения, планирования и проверки решений.`
  }[family];
  return `${text} Важно уметь не просто повторить формулировку «${esc(l.topic)}», а распознать соответствующую ситуацию и объяснить, почему выбранный способ подходит.`;
}
function videoLinks(l){
  const query=encodeURIComponent(`${l.subject} ${l.grade} класс ${l.topic} урок`);
  const resh=encodeURIComponent(`site:resh.edu.ru ${l.subject} ${l.grade} класс ${l.topic}`);
  return `<div class="videoGrid"><a class="videoCard" target="_blank" rel="noreferrer" href="https://www.youtube.com/results?search_query=${query}"><span>▶</span><div><b>YouTube</b><small>видеоуроки по теме</small></div></a><a class="videoCard" target="_blank" rel="noreferrer" href="https://rutube.ru/search/?query=${query}"><span>▷</span><div><b>RuTube</b><small>русскоязычные разборы</small></div></a><a class="videoCard" target="_blank" rel="noreferrer" href="https://yandex.ru/search/?text=${resh}"><span>РЭШ</span><div><b>Российская электронная школа</b><small>поиск официального урока</small></div></a></div><p class="sourceNote">Ссылки открывают поиск по точному названию темы, классу и предмету. Перед просмотром можно выбрать объяснение подходящей сложности.</p>`;
}
function sourcesBlock(l){
  return `<div class="sourceCards"><a target="_blank" rel="noreferrer" href="https://edsoo.ru/rabochie-programmy/"><b>Федеральная рабочая программа</b><span>проверка состава и последовательности тем</span></a><a target="_blank" rel="noreferrer" href="https://prosv.ru/catalog/uchebniki/"><b>Каталог «Просвещения»</b><span>учебные линии и электронные формы учебников</span></a><a target="_blank" rel="noreferrer" href="https://resh.edu.ru/"><b>РЭШ</b><span>видеоуроки и дополнительные материалы</span></a><a target="_blank" rel="noreferrer" href="https://fipi.ru/"><b>ФИПИ</b><span>экзаменационные модели и открытые банки</span></a></div><div class="bookRef"><b>Учебники-ориентиры для этой темы</b><p>${esc(l.books)}.</p><p>Конспект написан заново для «Знание 360»: он может следовать логике школьной программы и учебных линий, но не воспроизводит страницы учебника дословно.</p></div>`;
}

function openLesson(id){
  const l=allLessons.find(x=>x.id===id); if(!l)return;
  $('#catalog').classList.add('hidden'); $('#lessonView').classList.remove('hidden');
  const [color,icon]=meta(l.subject);
  const terms=(l.terms||[]).map((x,i)=>`<article class="termCard"><span>${String(i+1).padStart(2,'0')}</span><h3>${esc(x.term)}</h3><p>${esc(x.definition)}</p></article>`).join('');
  const rules=(l.formulas||[]).map((x,i)=>`<article class="ruleCard"><span>Правило ${i+1}</span><p>${esc(x)}</p></article>`).join('');
  const examples=(l.examples||[]).map((x,i)=>`<article class="workedExample"><div class="exampleNo">${i+1}</div><div><h3>${esc(x.title||`Разбор ${i+1}`)}</h3><p><b>Условие.</b> ${esc(x.problem)}</p><p><b>Как рассуждаем.</b> Определяем, какие понятия и правила главы относятся к условию, затем применяем их последовательно.</p><p class="solution"><b>Решение и ответ.</b> ${esc(x.solution)}</p></div></article>`).join('');
  const errors=(l.errors||[]).map((x,i)=>`<li><span>${i+1}</span><div><b>${esc(x)}</b><p>Проверь условие правила, терминологию и логику перехода. Ошибка исправляется возвращением к точному определению и повторной проверкой результата.</p></div></li>`).join('');
  const tasks=(l.tasks||[]).map((t,i)=>`<li class="task"><div class="taskQuestion"><span>${i+1}</span><p>${esc(t.q)}</p></div><button data-answer="a${l.id}_${i}">Показать ответ</button><div class="answer" id="a${l.id}_${i}"><b>Ответ:</b> ${esc(t.a)}</div></li>`).join('');
  const paragraphs=theoryParagraphs(l).map(p=>`<p>${p}</p>`).join('');
  const steps=algorithmSteps(l).map((x,i)=>`<li><span>${i+1}</span><p>${x}</p></li>`).join('');
  const mini=(l.terms||[]).slice(0,4).map(x=>`<div><b>${esc(x.term)}</b><span>${esc(x.definition)}</span></div>`).join('');
  $('#lessonArticle').innerHTML=`
    <header class="lessonHeader chapterHeader" style="--lesson:${color}"><div class="chapterKicker"><span>${icon}</span> Глава учебника «Знание 360»</div><p>${l.grade} класс · ${esc(l.subject)} · ${esc(l.exam)}</p><h1>${esc(l.topic)}</h1><p>Большой авторский конспект: подробная теория, наглядные схемы, пошаговые разборы, практика, видео и учебные ориентиры.</p></header>
    <section class="lessonHeroVisual">${lessonIllustration(l)}</section>
    <nav class="chapterNav"><a href="#chapterTheory">Теория</a><a href="#chapterTerms">Понятия</a><a href="#chapterRules">Правила</a><a href="#chapterExamples">Примеры</a><a href="#chapterPractice">Задания</a><a href="#chapterVideo">Видео</a></nav>
    <section id="chapterTheory" class="lessonSection textbookChapter"><p class="chapterLabel">01 · Большой конспект</p><h2>Разбираем тему от смысла к применению</h2>${paragraphs}<aside class="rememberBox"><b>Главная мысль</b><p>${esc(l.intro)} ${esc(l.deep)}</p></aside></section>
    <section class="lessonSection"><p class="chapterLabel">02 · Наглядная схема</p><h2>Как устроена система понятий</h2><p>Центральная тема связана с опорными терминами. Нажимать на схему не нужно: используйте её как карту для повторения перед ответом или контрольной.</p>${conceptMap(l)}</section>
    <section id="chapterTerms" class="lessonSection"><p class="chapterLabel">03 · Словарь главы</p><h2>Точные понятия</h2><div class="termGrid">${terms}</div><div class="miniSummary">${mini}</div></section>
    <section id="chapterRules" class="lessonSection"><p class="chapterLabel">04 · Правила и связи</p><h2>Что нужно понять и запомнить</h2><div class="rulesGrid">${rules}</div><h3 class="subTitle">Пошаговый алгоритм</h3><ol class="algorithmList">${steps}</ol></section>
    <section id="chapterExamples" class="lessonSection"><p class="chapterLabel">05 · Учимся на образцах</p><h2>Решённые примеры</h2><p>В каждом разборе отделяйте условие, ход мысли и итог. Такая запись позволяет восстановить решение и увидеть место возможной ошибки.</p><div class="examplesStack">${examples}</div></section>
    <section class="lessonSection applicationSection"><p class="chapterLabel">06 · Связь с жизнью</p><h2>Зачем нужна эта тема</h2><p>${realWorld(l)}</p><div class="applicationBanner"><span>${icon}</span><div><b>Задание-наблюдение</b><p>Найдите один пример темы «${esc(l.topic)}» в быту, книге, новостях, природе, технике или цифровой среде и объясните его с использованием двух точных терминов главы.</p></div></div></section>
    <section class="lessonSection"><p class="chapterLabel">07 · Контроль качества</p><h2>Типичные ошибки</h2><ol class="errorList">${errors}</ol></section>
    <section id="chapterPractice" class="lessonSection"><p class="chapterLabel">08 · Практикум</p><h2>Тематические задания с ответами</h2><p>Все задания относятся именно к теме «${esc(l.topic)}». Сначала выполните их самостоятельно, затем откройте ответ и сравните ход рассуждения.</p><ol class="tasks">${tasks}</ol></section>
    <section class="lessonSection examConnection"><p class="chapterLabel">09 · Проверочные работы</p><h2>Связь с ${esc(l.exam)}</h2><p>На проверочной или экзамене тема может проверяться через распознавание понятия, применение правила, анализ примера, работу с текстом, схемой или числовыми данными. Для уверенного результата нужно уметь объяснить определение, выполнить типовой алгоритм и проверить ответ.</p></section>
    <section id="chapterVideo" class="lessonSection"><p class="chapterLabel">10 · Смотреть и повторять</p><h2>Видео по теме</h2>${videoLinks(l)}</section>
    <section class="lessonSection"><p class="chapterLabel">11 · Методическая база</p><h2>Учебники и официальные источники</h2>${sourcesBlock(l)}<button id="doneBtn" class="doneButton">✓ Отметить главу пройденной</button></section>`;
  window.scrollTo({top:0,behavior:'smooth'});
  $('#doneBtn').onclick=()=>{toggleDone(l.id);updateProgress();$('#doneBtn').textContent='✓ Глава пройдена'};
  $$('[data-answer]').forEach(b=>b.onclick=()=>{const a=$('#'+b.dataset.answer);a.style.display=a.style.display==='block'?'none':'block';b.textContent=a.style.display==='block'?'Скрыть ответ':'Показать ответ';if(a.style.display==='block')incAnswers()});
}

function favorites(){try{return JSON.parse(localStorage.getItem('z360fav')||'[]')}catch{return[]}}
function done(){try{return JSON.parse(localStorage.getItem('z360done')||'[]')}catch{return[]}}
function toggleFav(id){let a=favorites();a=a.includes(id)?a.filter(x=>x!==id):[...a,id];localStorage.setItem('z360fav',JSON.stringify(a));render();updateProgress()}
function toggleDone(id){let a=done();if(!a.includes(id))a.push(id);localStorage.setItem('z360done',JSON.stringify(a))}
function incAnswers(){localStorage.setItem('z360answers',String(Number(localStorage.getItem('z360answers')||0)+1));updateProgress()}
function updateProgress(){if($('#doneCount'))$('#doneCount').textContent=done().length;if($('#favCount'))$('#favCount').textContent=favorites().length;if($('#answerCount'))$('#answerCount').textContent=localStorage.getItem('z360answers')||0}
function renderExams(exam){const eligible=allLessons.filter(l=>l.exam===exam).slice(0,12);$('#examGrid').innerHTML=eligible.map(l=>`<article class="examCard"><b>${l.grade} класс · ${esc(l.subject)}</b><h3>${esc(l.topic)}</h3><p>${esc((l.intro||'').slice(0,130))}…</p><button data-open="${l.id}">Открыть главу</button></article>`).join('');$$('[data-open]').forEach(b=>b.onclick=()=>openLesson(Number(b.dataset.open)))}

// ---------- Помощники ----------
let recognition=null,isRecording=false,selectedPhoto=null;
function initAssistants(){
  initSpeech();
  const photo=$('#photoInput'); if(photo) photo.onchange=previewPhoto;
  $$('.promptChips [data-prompt]').forEach(b=>b.onclick=()=>{$('#aiQuestion').value=b.dataset.prompt;answerTutor()});
}
function initSpeech(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const btn=$('#recordBtn'),status=$('#speechStatus');
  if(!btn)return;
  if(!SR){btn.disabled=true;btn.textContent='Микрофон не поддерживается';status.textContent='Откройте в Chrome или Edge';return}
  recognition=new SR();recognition.lang='ru-RU';recognition.continuous=true;recognition.interimResults=true;
  let finalText='';
  recognition.onstart=()=>{isRecording=true;btn.textContent='■ Остановить запись';status.textContent='Идёт запись';status.classList.add('recording');finalText=$('#speechText').value.trim()};
  recognition.onresult=e=>{let interim='';for(let i=e.resultIndex;i<e.results.length;i++){const t=e.results[i][0].transcript;if(e.results[i].isFinal)finalText+=(finalText?' ':'')+t;else interim+=t}$('#speechText').value=(finalText+(interim?' '+interim:'')).trim()};
  recognition.onerror=e=>{const map={notAllowed:'Доступ к микрофону запрещён',audioCapture:'Микрофон не найден','not-allowed':'Разрешите доступ к микрофону','no-speech':'Речь не распознана'};status.textContent=map[e.error]||`Ошибка микрофона: ${e.error}`;stopSpeechUI()};
  recognition.onend=()=>stopSpeechUI();
}
function stopSpeechUI(){isRecording=false;const b=$('#recordBtn'),s=$('#speechStatus');if(b)b.textContent='● Начать запись';if(s){s.classList.remove('recording');if(!/ошиб|запрещ|разреш/i.test(s.textContent))s.textContent='Запись завершена'}}
function toggleSpeech(){if(!recognition)return;try{if(isRecording)recognition.stop();else recognition.start()}catch(e){$('#speechStatus').textContent='Перезапустите запись через секунду'}}
function buildSummary(){
  const text=$('#speechText').value.trim(); if(!text){$('#summaryOut').innerHTML='<div class="resultCard"><p>Продиктуйте или вставьте текст урока.</p></div>';return}
  const ss=sentences(text); const words=slug(text).split(' ').filter(w=>w.length>4&&!['который','которая','потому','чтобы','также','этого','можно','нужно'].includes(w));
  const freq={};words.forEach(w=>freq[w]=(freq[w]||0)+1);const keys=Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x[0]);
  const keySent=[ss[0],...ss.slice(1).sort((a,b)=>keys.filter(k=>slug(b).includes(k)).length-keys.filter(k=>slug(a).includes(k)).length).slice(0,4)].filter(Boolean);
  $('#summaryOut').innerHTML=`<div class="resultCard"><h4>Структурированный конспект</h4><p><b>Тема:</b> ${esc(keySent[0]||'Продиктованный материал')}</p><ol class="resultSteps">${keySent.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><div class="keywords">${keys.map(k=>`<span>${esc(k)}</span>`).join('')}</div><p class="resultAnswer">Итог: повторите ключевые понятия и сформулируйте один собственный пример.</p></div>`;
}
function previewPhoto(e){selectedPhoto=e.target.files?.[0]||null;const box=$('#photoPreview');if(!selectedPhoto){box.classList.add('hidden');return}const url=URL.createObjectURL(selectedPhoto);box.innerHTML=`<img src="${url}" alt="Загруженное домашнее задание">`;box.classList.remove('hidden');$('#ocrStatus').textContent='Фото добавлено. Нажмите «Решить домашнее задание».'}
function normalizeMath(s){return s.replace(/[−–—]/g,'-').replace(/[×·]/g,'*').replace(/:/g,'/').replace(/,/g,'.').replace(/²/g,'^2').replace(/³/g,'^3').replace(/\s+/g,'').replace(/(\d)([a-zа-я])/gi,'$1*$2').replace(/([a-zа-я])(\d)/gi,'$1*$2')}
function evalExpr(expr,xValue){let e=normalizeMath(expr).replace(/\^/g,'**').replace(/x/gi,`(${xValue})`);if(!/^[0-9+\-*/().*]+$/.test(e))throw new Error('bad');return Function(`"use strict";return (${e})`)()}
function formatNum(n){return Number.isInteger(n)?String(n):String(Math.round(n*100000)/100000).replace('.',',')}
function solveEquation(q){
  const clean=q.replace(/реш(и|ите)|найд(и|ите)\s*x|корни|уравнение/gi,'').trim();const m=clean.match(/([^=]+)=([^;\n]+)/);if(!m||!/x/i.test(clean))return null;
  try{const f=x=>evalExpr(m[1],x)-evalExpr(m[2],x);const f0=f(0),f1=f(1),fm=f(-1),a=(f1+fm)/2-f0,b=(f1-fm)/2,c=f0;
    if(Math.abs(a)<1e-9){if(Math.abs(b)<1e-9)return {title:'Уравнение',steps:['После переноса частей коэффициент при x равен нулю.'],answer:Math.abs(c)<1e-9?'Бесконечно много решений.':'Решений нет.'};const x=-c/b;return {title:'Линейное уравнение',steps:[`Приводим к виду ${formatNum(b)}x + ${formatNum(c)} = 0.`,`Переносим свободный член: ${formatNum(b)}x = ${formatNum(-c)}.`,`Делим на ${formatNum(b)}: x = ${formatNum(x)}.`],answer:`x = ${formatNum(x)}`}}
    const D=b*b-4*a*c;const steps=[`Приводим к виду ${formatNum(a)}x² + ${formatNum(b)}x + ${formatNum(c)} = 0.`,`D = b² − 4ac = ${formatNum(D)}.`];if(D<0)return{title:'Квадратное уравнение',steps,answer:'Действительных корней нет.'};if(Math.abs(D)<1e-9){const x=-b/(2*a);steps.push(`D = 0, поэтому x = −b/(2a) = ${formatNum(x)}.`);return{title:'Квадратное уравнение',steps,answer:`x = ${formatNum(x)}`}}const x1=(-b+Math.sqrt(D))/(2*a),x2=(-b-Math.sqrt(D))/(2*a);steps.push(`x₁ = ${formatNum(x1)}, x₂ = ${formatNum(x2)}.`);return{title:'Квадратное уравнение',steps,answer:`x₁ = ${formatNum(x1)}; x₂ = ${formatNum(x2)}`}
  }catch{return null}
}
function solvePercent(q){
  let m=q.match(/(?:найд\w*\s*)?(\d+(?:[.,]\d+)?)\s*%\s*(?:от|числа)\s*(\d+(?:[.,]\d+)?)/i);if(m){const p=+m[1].replace(',','.'),n=+m[2].replace(',','.');return{title:'Задача на проценты',steps:[`${p}% = ${p}/100.`,`Умножаем ${n} × ${p}/100 = ${formatNum(n*p/100)}.`],answer:formatNum(n*p/100)}}
  m=q.match(/(?:скидк\w*|уменьш\w*)[^\d]*(\d+(?:[.,]\d+)?)\s*%[^\d]*(\d+(?:[.,]\d+)?)/i);if(m){const p=+m[1].replace(',','.'),n=+m[2].replace(',','.');const r=n*(1-p/100);return{title:'Цена со скидкой',steps:[`Размер скидки: ${n} × ${p}/100 = ${formatNum(n*p/100)}.`,`Вычитаем скидку из исходной цены.`],answer:`${formatNum(r)} ₽`}}
  return null;
}
function solveOhm(q){const U=q.match(/U\s*=\s*(\d+(?:[.,]\d+)?)/i),R=q.match(/R\s*=\s*(\d+(?:[.,]\d+)?)/i),I=q.match(/I\s*=\s*(\d+(?:[.,]\d+)?)/i);if(U&&R&&!I){const u=+U[1].replace(',','.'),r=+R[1].replace(',','.');return{title:'Закон Ома',steps:['Используем I = U/R.',`I = ${u}/${r} = ${formatNum(u/r)}.`],answer:`I = ${formatNum(u/r)} А`}}if(I&&R&&!U){const i=+I[1].replace(',','.'),r=+R[1].replace(',','.');return{title:'Закон Ома',steps:['Используем U = IR.',`U = ${i} × ${r} = ${formatNum(i*r)}.`],answer:`U = ${formatNum(i*r)} В`}}if(U&&I&&!R){const u=+U[1].replace(',','.'),i=+I[1].replace(',','.');return{title:'Закон Ома',steps:['Используем R = U/I.',`R = ${u}/${i} = ${formatNum(u/i)}.`],answer:`R = ${formatNum(u/i)} Ом`}}return null}
function solveArithmetic(q){
  const candidates=q.match(/[\d.,()\s+\-×*·:/^²]{3,}/g)||[];const expr=candidates.sort((a,b)=>b.length-a.length)[0];if(!expr||!/[+\-×*·:/^]/.test(expr))return null;try{const e=normalizeMath(expr).replace(/\^/g,'**');if(!/^[0-9+\-*/().*]+$/.test(e))return null;const val=Function(`"use strict";return (${e})`)();if(!Number.isFinite(val))return null;return{title:'Вычисление',steps:[`Записываем выражение: ${esc(expr.trim())}.`,'Выполняем действия с учётом скобок и порядка операций.'],answer:formatNum(val)}}catch{return null}
}
function bestLesson(q){const tokens=slug(q).split(' ').filter(w=>w.length>3);let best=null,score=0;allLessons.forEach(l=>{const hay=slug(`${l.topic} ${l.subject} ${l.intro} ${l.deep} ${(l.terms||[]).map(x=>x.term+' '+x.definition).join(' ')}`);let s=0;tokens.forEach(t=>{if(hay.includes(t))s+=t.length});if(slug(q).includes(slug(l.topic)))s+=50;if(s>score){score=s;best=l}});return score>=5?best:null}
function tokenScore(a,b){const aa=slug(a).split(' ').filter(w=>w.length>2),bb=new Set(slug(b).split(' ').filter(w=>w.length>2));return aa.reduce((n,w)=>n+(bb.has(w)?w.length:0),0)}
function solveFromLesson(q){
  const l=bestLesson(q);if(!l)return null;
  const term=(l.terms||[]).find(x=>slug(q).includes(slug(x.term)));
  if(term&&/(что такое|определ|означает|кто такой|кто такая|что значит)/i.test(q)){
    return{title:`${l.subject}: ${term.term}`,steps:[`Определяем ключевое понятие в вопросе: «${esc(term.term)}».`,`Используем точное определение из тематической базы.`],answer:esc(term.definition)};
  }
  const task=(l.tasks||[]).map(t=>({t,score:tokenScore(q,t.q)})).sort((a,b)=>b.score-a.score)[0];
  if(task&&task.score>=10){
    const rules=(l.formulas||[]).slice(0,2);
    return{title:`${l.subject}: ${l.topic}`,steps:[`Сопоставляем условие с тематическим заданием: ${esc(task.t.q)}`,...rules.map(r=>`Применяем: ${esc(r)}`)],answer:esc(task.t.a)};
  }
  const ex=(l.examples||[]).map(x=>({x,score:tokenScore(q,x.problem)})).sort((a,b)=>b.score-a.score)[0];
  if(ex&&ex.score>=9){
    return{title:`${l.subject}: ${l.topic}`,steps:[`Находим совпадающий тип задания: ${esc(ex.x.problem)}`,`Используем разобранный способ решения этой темы.`],answer:esc(ex.x.solution)};
  }
  return null;
}
function solveHomeworkText(text){return solveEquation(text)||solvePercent(text)||solveOhm(text)||solveArithmetic(text)||solveFromLesson(text)}
function showSolution(res){if(!res){$('#photoOut').innerHTML='<div class="resultCard"><h4>Не удалось надёжно получить готовый ответ</h4><p>Вставьте полное условие: все числа, знаки, единицы, варианты ответа и сам вопрос. Локальная версия точно решает арифметические выражения, линейные и квадратные уравнения, проценты и задачи по закону Ома, а также отвечает на задания, уже представленные в базе сайта. Она не подменяет ответ рекомендацией уроков.</p></div>';return}$('#photoOut').innerHTML=`<div class="resultCard"><h4>${esc(res.title)}</h4><ol class="resultSteps">${res.steps.map(x=>`<li>${x}</li>`).join('')}</ol><p class="resultAnswer">Ответ: ${res.answer}</p></div>`}
async function analyzeHomework(){
  let text=$('#homeworkText').value.trim();const status=$('#ocrStatus');
  if(!text&&selectedPhoto){if(typeof Tesseract==='undefined'){status.textContent='Модуль распознавания не загрузился. Вставьте условие текстом.';return}try{status.textContent='Распознаю текст на фотографии…';const result=await Tesseract.recognize(selectedPhoto,'rus+eng',{logger:m=>{if(m.status==='recognizing text')status.textContent=`Распознаю текст: ${Math.round((m.progress||0)*100)}%`}});text=result.data.text.trim();$('#homeworkText').value=text;status.textContent='Текст распознан. Выполняю решение…'}catch(e){status.textContent='Не удалось распознать фото. Сделайте снимок ровнее или вставьте условие вручную.';return}}
  if(!text){showSolution(null);return}showSolution(solveHomeworkText(text));status.textContent='Решение готово.'
}
function answerTutor(){const q=$('#aiQuestion').value.trim();if(!q){$('#aiOut').innerHTML='<div class="resultCard"><p>Напишите вопрос или название темы.</p></div>';return}const l=bestLesson(q);if(!l){$('#aiOut').innerHTML='<div class="resultCard"><p>Точного совпадения в базе не найдено. Уточните класс, предмет и название темы.</p></div>';return}const term=(l.terms||[]).find(x=>slug(q).includes(slug(x.term)));const rules=(l.formulas||[]).slice(0,3);$('#aiOut').innerHTML=`<div class="resultCard"><h4>${esc(l.topic)} · ${l.grade} класс</h4><p>${term?`<b>${esc(term.term)}:</b> ${esc(term.definition)}.`:esc(l.intro)}</p><p>${esc(l.deep)}</p><ol class="resultSteps">${rules.map(r=>`<li>${esc(r)}</li>`).join('')}</ol><button class="openRelated" data-related="${l.id}">Открыть большой конспект</button></div>`;$('.openRelated').onclick=()=>openLesson(l.id)}

// ---------- События ----------
$('#gradeSelect').onchange=e=>{state.grade=e.target.value==='Все классы'?'Все':Number(e.target.value);state.show=12;updateSubjects();state.subject='Все';render()};
$('#subjectSelect').onchange=e=>{state.subject=e.target.value==='Все предметы'?'Все':e.target.value;state.show=12;render()};
$('#searchInput').oninput=e=>{state.query=slug(e.target.value);render()};
$('#moreBtn').onclick=()=>{state.show+=12;render()};
$('#favOnly').onclick=()=>{state.favOnly=!state.favOnly;$('#favOnly').textContent=state.favOnly?'★ Только избранное':'☆ Избранное';render()};
$('#lessonGrid').onclick=e=>{const f=e.target.closest('[data-fav]');if(f){e.stopPropagation();toggleFav(Number(f.dataset.fav));return}const c=e.target.closest('.lessonCard');if(c)openLesson(Number(c.dataset.id))};
$('#backBtn').onclick=()=>{$('#lessonView').classList.add('hidden');$('#catalog').classList.remove('hidden');location.hash='catalog'};
$$('.examTabs button').forEach(b=>b.onclick=()=>{$$('.examTabs button').forEach(x=>x.classList.remove('active'));b.classList.add('active');renderExams(b.dataset.exam)});
$('#themeBtn').onclick=()=>document.body.classList.toggle('dark');
$('#resetProgress').onclick=()=>{localStorage.removeItem('z360fav');localStorage.removeItem('z360done');localStorage.removeItem('z360answers');updateProgress();render()};
$('#recordBtn').onclick=toggleSpeech;
$('#clearSpeechBtn').onclick=()=>{$('#speechText').value='';$('#summaryOut').innerHTML=''};
$('#summarizeBtn').onclick=buildSummary;
$('#photoAnalyze').onclick=analyzeHomework;
$('#clearHomeworkBtn').onclick=()=>{$('#homeworkText').value='';$('#photoInput').value='';$('#photoPreview').innerHTML='';$('#photoPreview').classList.add('hidden');$('#photoOut').innerHTML='';$('#ocrStatus').textContent='';selectedPhoto=null};
$('#askBtn').onclick=answerTutor;

init();
