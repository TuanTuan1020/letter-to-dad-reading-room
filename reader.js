(() => {
  const root = document.documentElement;
  const article = document.querySelector('.reader-content');
  const chapters = [...article.querySelectorAll('section[id]')];
  const contentsLinks = [...document.querySelectorAll('a[data-chapter]')];
  const mobileContents = document.getElementById('mobile-contents');
  const progress = document.getElementById('reading-progress');
  const progressLabel = document.querySelector('[data-progress-label]');
  const fontSize = document.getElementById('font-size');
  const fontValue = document.getElementById('font-value');
  const themeToggle = document.getElementById('theme-toggle');
  const preferencePrefix = 'letter-reading-room:';

  function readPreference(name) {
    try {
      return window.localStorage.getItem(preferencePrefix + name);
    } catch {
      return null;
    }
  }

  function savePreference(name, value) {
    try {
      window.localStorage.setItem(preferencePrefix + name, value);
    } catch {
      // The control still works when local storage is unavailable.
    }
  }

  function setFontSize(size) {
    fontSize.value = size;
    root.style.setProperty('--reading-size', fontSize.value + 'px');
    fontValue.value = fontSize.value;
  }

  function setTheme(theme) {
    root.dataset.theme = theme;
    themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
  }

  const savedSize = Number(readPreference('font-size'));
  if (Number.isInteger(savedSize) && savedSize >= Number(fontSize.min) && savedSize <= Number(fontSize.max)) {
    setFontSize(savedSize);
  } else {
    setFontSize(fontSize.value);
  }
  setTheme(readPreference('theme') === 'dark' ? 'dark' : 'light');

  fontSize.addEventListener('input', () => {
    setFontSize(fontSize.value);
    savePreference('font-size', fontSize.value);
    scheduleReadingUpdate();
  });

  themeToggle.addEventListener('click', () => {
    setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
    savePreference('theme', root.dataset.theme);
  });

  let currentChapter;
  let lastPercent = -1;
  let frame = 0;

  function updateReadingState() {
    frame = 0;
    if (chapters.length === 0) return;
    const articleBox = article.getBoundingClientRect();
    const viewport = window.innerHeight;
    const scroll = window.scrollY;
    const scrollPadding = Number.parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    const chapterMargin = Number.parseFloat(getComputedStyle(chapters[0]).scrollMarginTop) || 0;
    const readingTop = Math.max(scrollPadding + chapterMargin, 0);
    const start = Math.max(0, articleBox.top + scroll - readingTop);
    const end = Math.max(start + 1, articleBox.bottom + scroll - viewport);
    const percent = Math.round(100 * Math.min(1, Math.max(0, (scroll - start) / (end - start))));

    if (percent !== lastPercent) {
      lastPercent = percent;
      progress.value = percent;
      if (progressLabel) progressLabel.textContent = percent + '%';
    }

    const readingLine = readingTop + 24;
    let visibleChapter = chapters[0];
    for (const chapter of chapters) {
      if (chapter.getBoundingClientRect().top > readingLine) break;
      visibleChapter = chapter;
    }
    if (articleBox.top < readingLine && articleBox.bottom <= viewport) {
      visibleChapter = chapters[chapters.length - 1];
    }

    if (visibleChapter !== currentChapter) {
      currentChapter = visibleChapter;
      for (const link of contentsLinks) {
        if (link.hash === '#' + visibleChapter.id) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      }
    }
  }

  function scheduleReadingUpdate() {
    if (!frame) frame = window.requestAnimationFrame(updateReadingState);
  }

  mobileContents?.addEventListener('click', event => {
    const link = event.target.closest('a[data-chapter]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    mobileContents.open = false;
    const target = chapters.find(chapter => link.hash === '#' + chapter.id);
    const heading = target?.querySelector('h2, h3');
    if (heading) {
      heading.tabIndex = -1;
      window.requestAnimationFrame(() => heading.focus({ preventScroll: true }));
    }
  });

  window.addEventListener('scroll', scheduleReadingUpdate, { passive: true });
  window.addEventListener('resize', scheduleReadingUpdate);
  window.addEventListener('hashchange', scheduleReadingUpdate);
  window.addEventListener('pageshow', scheduleReadingUpdate);
  if ('ResizeObserver' in window) new ResizeObserver(scheduleReadingUpdate).observe(article);
  document.fonts?.ready.then(scheduleReadingUpdate);
  scheduleReadingUpdate();
})();
