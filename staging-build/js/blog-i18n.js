(() => {
  const languages = new Set(['ar', 'de', 'es', 'fr', 'it', 'tr', 'zh']);
  const article = document.querySelector('.blog-article');
  const cards = [...document.querySelectorAll('.blog-card')];
  const getSlug = path => path.replace(/\/$/, '').split('/').pop().replace(/\.html$/, '');
  const articleSlug = article && getSlug(location.pathname);
  const elements = article ? [...article.querySelectorAll('h1,h2,h3,p,li,td,th,figcaption')].filter(node => !node.hasAttribute('data-blog-english-only')) : [];
  const back = article?.querySelector('a');
  const images = [...(article || document).querySelectorAll(article ? 'img[alt]' : '.blog-card img[data-blog-localize-alt]')];
  const meta = document.querySelector('meta[name="description"]');
  const originMeta = { title: document.title, description: meta?.content };
  const cardEntries = cards.map(card => {
    const link = card.querySelector('a');
    const title = card.querySelector('h2');
    const paragraphs = card.querySelectorAll('p');
    return { slug: getSlug(new URL(link.href).pathname), image: card.querySelector('img[data-blog-localize-alt]'), title, label: paragraphs[0], excerpt: paragraphs[1] };
  });
  const textNodes = article ? [back, ...elements] : cardEntries.flatMap(row => [row.title, row.label, row.excerpt]);
  const originals = textNodes.map(node => node.innerHTML);
  const originalAlts = images.map(image => image.alt);
  const articleAttrs = article && { lang: article.getAttribute('lang'), dir: article.getAttribute('dir') };
  textNodes.forEach(node => node.dataset.blogLocalized = '');
  let requested = 0;
  let rendered = 'en';
  const requests = new Map();

  function getArticle(slug, lang) {
    const key = slug + '.' + lang;
    if (!requests.has(key)) {
      requests.set(key, fetch('/js/blog-locales/' + key + '.json?v=54&round=60b')
        .then(response => {
          if (!response.ok) throw new Error('Blog locale unavailable: ' + key);
          return response.json();
        })
        .catch(error => { requests.delete(key); throw error; }));
    }
    return requests.get(key);
  }

  function preserveLinkLanguage(event) {
    const link = event.target.closest('.blog-card a, .blog-article a');
    if (!link) return;
    const lang = document.documentElement.lang;
    const destination = new URL(link.href, location.href);
    if (destination.origin !== location.origin) return;
    if (languages.has(lang)) destination.searchParams.set('lang', lang);
    else if (destination.searchParams.has('lang')) destination.searchParams.set('lang', 'en');
    else return;
    link.href = destination.pathname + destination.search + destination.hash;
  }

  for (const type of ['pointerdown', 'click', 'auxclick', 'contextmenu']) {
    document.addEventListener(type, preserveLinkLanguage, true);
  }

  function showEnglishBlocks(english) {
    article?.querySelectorAll('[data-blog-english-only]').forEach(node => { node.hidden = !english; });
    article?.querySelectorAll('[data-blog-locale-only]').forEach(node => { node.hidden = english; });
  }

  async function renderBlog(lang) {
    const request = ++requested;
    if (!languages.has(lang)) {
      if (rendered === 'en') return;
      textNodes.forEach((node, index) => { node.innerHTML = originals[index]; });
      images.forEach((image, index) => { image.alt = originalAlts[index]; });
      if (article) {
        for (const [name, value] of Object.entries(articleAttrs)) {
          if (value === null) article.removeAttribute(name);
          else article.setAttribute(name, value);
        }
        document.title = originMeta.title;
        if (meta) meta.content = originMeta.description;
      }
      showEnglishBlocks(true);
      rendered = 'en';
      return;
    }
    if (article) {
      const translation = await getArticle(articleSlug, lang);
      if (request !== requested || translation.blocks.length !== elements.length) return;
      back.innerHTML = translation.back;
      elements.forEach((node, index) => { node.innerHTML = translation.blocks[index]; });
      images.forEach((image, index) => { image.alt = translation.alts[index] || originalAlts[index]; });
      showEnglishBlocks(false);
      article.lang = lang;
      article.dir = lang === 'ar' ? 'rtl' : 'ltr';
      document.title = article.querySelector('h1').textContent;
      if (meta) {
        const summary = document.createElement('textarea');
        summary.innerHTML = translation.excerpt;
        meta.content = summary.value;
      }
    } else {
      await Promise.allSettled(cardEntries.map(async row => {
        const entry = await getArticle(row.slug, lang);
        if (request !== requested) return;
        row.title.innerHTML = entry.title;
        row.label.innerHTML = entry.label;
        row.excerpt.innerHTML = entry.excerpt;
        if (row.image && entry.alts?.[0]) row.image.alt = entry.alts[0];
      }));
      if (request !== requested) return;
    }
    rendered = lang;
  }

  function update(lang) {
    renderBlog(lang).catch(error => console.error(error));
  }
  window.addEventListener('languageChanged', event => {
    const rendering = renderBlog(event.detail.lang).catch(error => console.error(error));
    event.detail.waitUntil?.(rendering);
  });
  update(document.documentElement.lang);
})();

