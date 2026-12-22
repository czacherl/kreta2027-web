/* DE/EN/GR guest view. German source is canonical; translations are local. */
(() => {
  'use strict';
  const dictionary = window.KRETA_TRANSLATIONS || {};
  const languages = new Set(['de', 'en', 'gr']);
  const htmlLang = {de:'de', en:'en-GB', gr:'el'};
  const googleLang = {de:'de', en:'en-GB', gr:'el'};
  const label = {de:'Sprache', en:'Language', gr:'Γλώσσα'};
  const normal = s => s.trim().replace(/\s+/g,' ');
  const actualPage = /(?:^|\/)(index|feier|unterkunft|rsvp|bildnachweise)\.html$/i;
  const getLang = () => {
    const param = new URL(location.href).searchParams.get('lang');
    if (languages.has(param)) return param;
    try {
      const saved = localStorage.getItem('kreta-language');
      if (languages.has(saved)) return saved;
    } catch {}
    return 'de';
  };
  let current = getLang();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!normal(node.nodeValue || '') ||
          node.parentElement.closest('script,style,.lang-switch,[data-no-translate]')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  const nodes = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const source = node.nodeValue;
    const key = normal(source);
    if (Object.hasOwn(dictionary,key)) nodes.push([node,source,key]);
  }
  const attributes = [];
  for (const element of document.body.querySelectorAll('[alt],[aria-label],[title],[placeholder]')) {
    if (element.closest('.lang-switch,[data-no-translate]')) continue;
    for (const attr of ['alt','aria-label','title','placeholder']) {
      const source = element.getAttribute(attr);
      if (source && Object.hasOwn(dictionary,normal(source))) attributes.push([element,attr,source]);
    }
  }
  const title = document.title;
  const links = [...document.querySelectorAll('a[href]')].map(a=>[a,a.getAttribute('href')])
    .filter(([a,value]) => value && !value.startsWith('#') && !/^[a-z][a-z0-9+.-]*:|^\/\//i.test(value)
      && actualPage.test(value.split(/[?#]/)[0]));
  const translate = (source, lang) => lang==='de' ? source :
    (dictionary[normal(source)]?.[lang] ?? source);
  function localizeForm(lang) {
    // The form's question labels themselves are maintained in Google Forms.
    // hl only selects Google's own interface language.
    const direct = document.getElementById('rsvp-direct');
    const frame = document.getElementById('rsvp-frame');
    for (const el of [direct,frame]) {
      if (!el) continue;
      const attr = el===direct ? 'href':'src';
      const source = el.getAttribute(attr);
      if (!source) continue;
      try {
        const url = new URL(source,location.href);
        if (url.protocol==='https:' && url.hostname==='docs.google.com' && /^\/forms\/d\/(?:e\/)?[A-Za-z0-9_-]+\/viewform\/?$/.test(url.pathname)) {
          url.searchParams.set('hl',googleLang[lang]);
          if (url.href!==source) el.setAttribute(attr,url.href);
        }
      } catch {}
    }
  }
  function apply(lang, remember, updateUrl) {
    if (!languages.has(lang)) lang='de';
    current=lang;
    document.documentElement.lang=htmlLang[lang];
    for (const [node,source,key] of nodes) {
      if (lang==='de') node.nodeValue=source;
      else {
        const leading=source.match(/^\s*/)[0], trailing=source.match(/\s*$/)[0];
        node.nodeValue=leading+dictionary[key][lang]+trailing;
      }
    }
    for (const [element,attr,source] of attributes) element.setAttribute(attr,translate(source,lang));
    document.title=translate(title,lang);
    for (const [a,source] of links) {
      const url = new URL(source,location.href);
      url.searchParams.set('lang',lang);
      // Keep local links relative so both the Mac preview and future hosting work.
      const path=source.split(/[?#]/)[0];
      a.setAttribute('href',path+url.search+url.hash);
    }
    for (const sw of document.querySelectorAll('.lang-switch')) {
      sw.setAttribute('aria-label',label[lang]);
      for (const button of sw.querySelectorAll('[data-lang]')) {
        const selected=button.dataset.lang===lang;
        button.setAttribute('aria-pressed',String(selected));
      }
    }
    if (remember) {try {localStorage.setItem('kreta-language',lang)} catch {}}
    if (updateUrl) {
      const url=new URL(location.href);
      url.searchParams.set('lang',lang);
      try {history.replaceState(null,'',url.href)} catch {}
    }
    localizeForm(lang);
  }
  for (const button of document.querySelectorAll('.lang-switch [data-lang]')) {
    button.addEventListener('click',()=>apply(button.dataset.lang,true,true));
  }
  apply(current, false, false);
})();
