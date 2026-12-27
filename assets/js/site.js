// Google Analytics 4 — Mastering NDA/NA English
(function(){
  if(window.__mneGa4Loaded)return;
  window.__mneGa4Loaded=true;
  window.dataLayer=window.dataLayer||[];
  function gtag(){window.dataLayer.push(arguments);}
  window.gtag=window.gtag||gtag;
  gtag('js',new Date());
  gtag('config','G-RBR6HZ4RVR');
  var ga=document.createElement('script');
  ga.async=true;
  ga.src='https://www.googletagmanager.com/gtag/js?id=G-RBR6HZ4RVR';
  document.head.appendChild(ga);
})();
// V118 navigation bridge + legal footer links + colourful dropdowns/mobile tabs + PWA support
(function(){
  if(!document.querySelector('script[data-mne-chat-widget-loader]')){const chat=document.createElement('script');chat.src='assets/js/site-chat-widget-v1.js?v=1';chat.setAttribute('data-mne-chat-widget-loader','');document.head.appendChild(chat);}

  // PWA shell: manifest, theme, install support and service-worker registration.
  if(!document.querySelector('link[rel="manifest"]')){
    const manifest=document.createElement('link');
    manifest.rel='manifest';
    manifest.href='manifest.webmanifest?v=2';
    document.head.appendChild(manifest);
  }
  if(!document.querySelector('meta[name="theme-color"]')){
    const theme=document.createElement('meta');
    theme.name='theme-color';
    theme.content='#071a35';
    document.head.appendChild(theme);
  }
  if(!document.querySelector('link[data-mce-pwa="v117"]')){
    const pwaStyle=document.createElement('link');
    pwaStyle.rel='stylesheet';
    pwaStyle.href='assets/css/pwa-v116.css?v=116';
    pwaStyle.dataset.mcePwa='v117';
    document.head.appendChild(pwaStyle);
  }
  if(!document.querySelector('link[rel="apple-touch-icon"]')){
    const appleIcon=document.createElement('link');
    appleIcon.rel='apple-touch-icon';
    appleIcon.sizes='192x192';
    appleIcon.href='assets/images/app-icon-192.png?v=2';
    document.head.appendChild(appleIcon);
  }
  [
    ['mobile-web-app-capable','yes'],
    ['apple-mobile-web-app-capable','yes'],
    ['apple-mobile-web-app-status-bar-style','black-translucent'],
    ['apple-mobile-web-app-title','NDA English']
  ].forEach(([name,content])=>{
    if(!document.querySelector(`meta[name="${name}"]`)){
      const meta=document.createElement('meta');
      meta.name=name;
      meta.content=content;
      document.head.appendChild(meta);
    }
  });
  if(window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone===true){
    document.documentElement.classList.add('mne-pwa-standalone');
  }
  if('serviceWorker' in navigator){
    window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js?v=2',{scope:'./'}).catch(()=>{}),{once:true});
  }
  let deferredInstallPrompt=null;
  const installBtn=document.createElement('button');
  installBtn.type='button';
  installBtn.className='mne-install-app';
  installBtn.setAttribute('aria-label','Install Mastering NDA/NA English app');
  installBtn.innerHTML='<span class="dot" aria-hidden="true"></span><span>Install App</span>';
  const mountInstallButton=()=>{if(!installBtn.isConnected)document.body.appendChild(installBtn);};
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();
    deferredInstallPrompt=event;
    mountInstallButton();
    installBtn.classList.add('show');
  });
  installBtn.addEventListener('click',async()=>{
    if(!deferredInstallPrompt)return;
    deferredInstallPrompt.prompt();
    try{await deferredInstallPrompt.userChoice;}catch(e){}
    deferredInstallPrompt=null;
    installBtn.classList.remove('show');
  });
  window.addEventListener('appinstalled',()=>{
    deferredInstallPrompt=null;
    installBtn.classList.remove('show');
  });

  // Load the lightweight visual enhancement styles site-wide.
  if(!document.querySelector('link[data-mce-highlights="v58"]')){
    const style=document.createElement('link');
    style.rel='stylesheet';
    style.href='assets/css/highlights-v58.css?v=58';
    style.dataset.mceHighlights='v58';
    document.head.appendChild(style);
  }
  if(!document.querySelector('link[data-mce-about-nav="v59"]')){
    const style=document.createElement('link');
    style.rel='stylesheet';
    style.href='assets/css/about-nav-v59.css?v=59';
    style.dataset.mceAboutNav='v59';
    document.head.appendChild(style);
  }
  if(!document.querySelector('link[data-mce-mobile-nav="v60"]')){
    const style=document.createElement('link');
    style.rel='stylesheet';
    style.href='assets/css/mobile-nav-v60.css?v=60';
    style.dataset.mceMobileNav='v60';
    document.head.appendChild(style);
  }

  const nav=document.querySelector('.site-header .nav');
  const currentPage=(location.pathname.split('/').pop()||'index.html').toLowerCase();
  // Learning Word Bank is a separate navigation destination from timed Vocabulary Practice.
  if(nav && !nav.querySelector('a[href="vocabulary-500-words.html"]')){
    const wordLink=document.createElement('a');wordLink.href='vocabulary-500-words.html';wordLink.textContent='Word Bank';if(currentPage==='vocabulary-500-words.html'){wordLink.classList.add('active');wordLink.setAttribute('aria-current','page');}
    const ssb=nav.querySelector('a[href="ssb-corner.html"]');if(ssb)nav.insertBefore(wordLink,ssb);else nav.appendChild(wordLink);
  }


  // Group all interactive test destinations under one clean top-level Online Practice dropdown.
  if(nav){
    const practicePages=[
      ['quizzes.html','PYQs & Sample Papers'],
      ['section-practice.html','Section-wise Practice'],
      ['topic-practice.html','Topic-wise Grammar Practice'],
      ['vocabulary-practice.html','Vocabulary Practice'],
      ['golden-rules-practice.html','English Grammar Mastery Challenge']
    ];
    const practiceHrefs=new Set(practicePages.map(([href])=>href));
    const existingPracticeLinks=[...nav.querySelectorAll('a')].filter(a=>practiceHrefs.has((a.getAttribute('href')||'').split('?')[0]));
    let practiceDrop=nav.querySelector('.online-practice-dropdown');

    if(!practiceDrop){
      practiceDrop=document.createElement('div');
      practiceDrop.className='nav-dropdown online-practice-dropdown';
      const toggle=document.createElement('button');
      toggle.className='nav-dropdown-toggle';
      toggle.type='button';
      toggle.setAttribute('aria-expanded','false');
      toggle.setAttribute('aria-haspopup','true');
      toggle.innerHTML='Online Practice <span aria-hidden="true">⌄</span>';
      const menu=document.createElement('div');
      menu.className='nav-dropdown-menu';
      practiceDrop.append(toggle,menu);

      const firstPracticeTop=[...nav.children].find(el=>{
        if(el.matches('a')) return practiceHrefs.has((el.getAttribute('href')||'').split('?')[0]);
        return false;
      });
      if(firstPracticeTop) nav.insertBefore(practiceDrop,firstPracticeTop);
      else {
        const studyDrop=nav.querySelector('.study-material-dropdown');
        const resourceLink=[...nav.querySelectorAll(':scope > a')].find(a=>a.getAttribute('href')==='resources.html');
        const anchor=studyDrop||resourceLink;
        if(anchor) anchor.insertAdjacentElement('afterend',practiceDrop);
        else nav.appendChild(practiceDrop);
      }
    }

    const toggle=practiceDrop.querySelector('.nav-dropdown-toggle');
    const menu=practiceDrop.querySelector('.nav-dropdown-menu');
    const onPracticePage=practicePages.some(([href])=>href===currentPage);
    if(onPracticePage) toggle?.classList.add('active');

    if(menu){
      menu.innerHTML='';
      practicePages.forEach(([href,label])=>{
        const a=document.createElement('a');
        a.href=href;
        a.textContent=label;
        a.classList.add('mce-nav-color');
        if(href===currentPage)a.classList.add('active');
        menu.appendChild(a);
      });
    }

    existingPracticeLinks.forEach(a=>{
      if(!a.closest('.online-practice-dropdown')) a.remove();
    });
  }

  // Keep only the first four About NDA Exam items and colour-highlight them.
  if(nav){
    const aboutDrop=[...nav.querySelectorAll('.nav-dropdown')].find(drop=>{
      const toggle=drop.querySelector('.nav-dropdown-toggle');
      return toggle && toggle.textContent.trim().toLowerCase().startsWith('about nda exam');
    });
    if(aboutDrop){
      aboutDrop.classList.add('about-nda-dropdown');
      const aboutLinks=[...aboutDrop.querySelectorAll('.nav-dropdown-menu a')];
      aboutLinks.slice(4).forEach(a=>a.remove());
      aboutLinks.slice(0,4).forEach(a=>a.classList.add('mce-about-nav-color'));
    }
  }

  if(nav && !nav.querySelector('.study-material-dropdown')){
    const resourceLink=[...nav.querySelectorAll('a[href="resources.html"]')][0];
    if(resourceLink){
      // Keep the dropdown focused on core Study Material pages only.
      // PYQs and Mock Tests remain available through their existing pages/cards and the separate Online Practice navigation.
      const studyPages=[
        ['resources.html','Study Material Home'],
        ['nda-english-syllabus.html','NDA English Syllabus'],
        ['nda-english-exam-pattern.html','NDA English Exam Pattern']
      ];
      const studySectionPages=[
        ...studyPages.map(([href])=>href),
        'nda-english-pyq.html',
        'nda-english-mock-test.html',
        'nda-english-grammar.html',
        'nda-english-vocabulary.html',
        'nda-english-comprehension.html',
        'nda-english-cohesion.html'
      ];
      const onStudyPage=studySectionPages.includes(currentPage);
      const wrap=document.createElement('div');
      wrap.className='nav-dropdown study-material-dropdown';
      const toggle=document.createElement('button');
      toggle.className='nav-dropdown-toggle'+(onStudyPage?' active':'');
      toggle.type='button';
      toggle.setAttribute('aria-expanded','false');
      toggle.setAttribute('aria-haspopup','true');
      toggle.innerHTML='NDA/NA Study Material <span aria-hidden="true">⌄</span>';
      const menu=document.createElement('div');
      menu.className='nav-dropdown-menu';
      studyPages.forEach(([href,label])=>{
        const a=document.createElement('a');
        a.href=href;
        a.textContent=label;
        a.classList.add('mce-nav-color');
        if(href===currentPage)a.classList.add('active');
        menu.appendChild(a);
      });
      wrap.append(toggle,menu);
      resourceLink.replaceWith(wrap);
    }
  }

  // Highlight the free grammar PDF in the shared main navigation.
  if(nav && !nav.querySelector('.mne-golden-nav')){
    const a=document.createElement('a');
    a.href='resources.html#golden-rules';
    a.textContent='100 Golden Rules';
    a.className='mne-golden-nav';
    a.style.cssText='background:#fff1c9;color:#624400;font-weight:800;border:1px solid #d9b65c;border-radius:8px;padding:8px 10px';
    const anchor=nav.querySelector('.study-material-dropdown')||nav.querySelector('a[href="resources.html"]');
    if(anchor)anchor.insertAdjacentElement('afterend',a);else nav.appendChild(a);
  }

  // Give every top-level mobile navigation item a different colour.
  // Practice navigation items receive a soft blinking/glow treatment.
  if(nav){
    [...nav.children].forEach((item,i)=>{
      const control=item.matches('a')?item:item.querySelector(':scope > .nav-dropdown-toggle');
      if(!control)return;
      control.classList.add('mce-topnav',`mce-topnav-theme-${Math.min(i,6)}`);
    });
    nav.querySelector('.study-material-dropdown > .nav-dropdown-toggle')?.classList.add('mce-attention-nav');
    nav.querySelector('.online-practice-dropdown > .nav-dropdown-toggle')?.classList.add('mce-attention-nav');
  }

  const page=currentPage;

  // Colour the complete Study Material page without changing any resource links or content.
  if(page==='resources.html'){
    document.body.classList.add('resource-colour-theme');
    const selectors=[
      'main article[class*="card"]',
      'main a[class*="card"]',
      'main .resource-tile',
      'main .study-path .step',
      'main .golden-rule-samples > div',
      'main [class*="-grid"] > div[class*="card"]'
    ];
    const cards=[...new Set(selectors.flatMap(sel=>[...document.querySelectorAll(sel)]))];
    cards.forEach((card,i)=>{
      card.classList.add('mce-color-card',`mce-theme-${i%8}`);
    });
  }

  // Turn the four syllabus core areas into colourful, fully clickable learning cards.
  if(page==='nda-english-syllabus.html'){
    const heading=[...document.querySelectorAll('.seo-guide-section h2')].find(h=>h.textContent.trim().toLowerCase()==='core areas to prepare');
    const grid=heading?.parentElement?.querySelector('.seo-guide-grid');
    const cards=grid?[...grid.querySelectorAll('.seo-guide-card')]:[];
    const destinations=[
      ['nda-english-grammar.html','grammar','Open Grammar & Usage materials'],
      ['nda-english-vocabulary.html','vocabulary','Open Vocabulary materials'],
      ['nda-english-comprehension.html','comprehension','Open Comprehension materials'],
      ['nda-english-cohesion.html','cohesion','Open Cohesion & Sentence Sense materials']
    ];
    if(cards.length>=4){
      grid.classList.add('seo-core-grid');
      cards.slice(0,4).forEach((card,i)=>{
        const [href,theme,label]=destinations[i];
        const link=document.createElement('a');
        link.href=href;
        link.className=`seo-guide-card seo-core-card ${theme}`;
        link.setAttribute('aria-label',label);
        link.innerHTML=card.innerHTML;
        card.replaceWith(link);
      });
    }
  }

  // Ensure legal links are available consistently in public-page footers.
  document.querySelectorAll('.footer-links').forEach(footerLinks=>{
    const legalLinks=[
      ['privacy.html','Privacy Policy'],
      ['terms.html','Terms & Conditions'],
      ['disclaimer.html','Disclaimer']
    ];
    legalLinks.forEach(([href,label])=>{
      if(!footerLinks.querySelector(`a[href="${href}"]`)){
        const a=document.createElement('a');
        a.href=href;
        a.textContent=label;
        footerLinks.appendChild(a);
      }
    });
  });

  // Run the original site behaviour unchanged after the navigation/page enhancement.
  const core=document.createElement('script');
  core.src='assets/js/site-core-v55.js?v=55r1';
  core.async=false;
  document.head.appendChild(core);
})();
