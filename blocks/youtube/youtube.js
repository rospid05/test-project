/**
 * Extracts the video ID and start time from any common YouTube URL format:
 * youtube.com/watch?v=ID, youtu.be/ID, youtube.com/embed/ID, youtube.com/shorts/ID
 */
function parseYouTubeUrl(value) {
  if (!value) return null;
  let url;
  try {
    url = new URL(value.trim());
  } catch (e) {
    // a bare 11-character video ID is accepted too
    return /^[\w-]{11}$/.test(value.trim()) ? { id: value.trim(), start: 0 } : null;
  }

  let id = null;
  const host = url.hostname.replace(/^www\.|^m\./, '');
  if (host === 'youtu.be') {
    [, id] = url.pathname.split('/');
  } else if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
    if (url.searchParams.get('v')) {
      id = url.searchParams.get('v');
    } else {
      const match = url.pathname.match(/\/(embed|shorts|live|v)\/([\w-]{11})/);
      if (match) [, , id] = match;
    }
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null;

  const t = url.searchParams.get('t') || url.searchParams.get('start') || '0';
  const start = parseInt(t.replace(/s$/, ''), 10) || 0;
  return { id, start };
}

function readCell(row) {
  if (!row) return '';
  const link = row.querySelector('a');
  return (link ? link.href : row.textContent).trim();
}

function loadPlayer(block, { id, start }, title) {
  const params = new URLSearchParams({ autoplay: 1, rel: 0, playsinline: 1 });
  if (start) params.set('start', start);

  const iframe = document.createElement('iframe');
  iframe.src = `https://www.youtube-nocookie.com/embed/${id}?${params}`;
  iframe.title = title;
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
  iframe.allowFullscreen = true;
  iframe.loading = 'lazy';

  const wrapper = block.querySelector('.youtube-wrapper');
  wrapper.replaceChildren(iframe);
  iframe.focus();
}

export default function decorate(block) {
  const [urlRow, titleRow] = [...block.children];
  const video = parseYouTubeUrl(readCell(urlRow));
  const title = readCell(titleRow) || 'YouTube video';

  const wrapper = document.createElement('div');
  wrapper.className = 'youtube-wrapper';

  if (!video) {
    wrapper.classList.add('youtube-empty');
    wrapper.textContent = 'Add a valid YouTube URL';
    block.replaceChildren(wrapper);
    return;
  }

  // lightweight facade: thumbnail + play button, the real player loads on click
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'youtube-play';
  button.setAttribute('aria-label', `Play video: ${title}`);

  const img = document.createElement('img');
  img.src = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
  img.alt = '';
  img.loading = 'lazy';
  img.width = 480;
  img.height = 360;

  const icon = document.createElement('span');
  icon.className = 'youtube-play-icon';
  icon.setAttribute('aria-hidden', 'true');

  button.append(img, icon);
  button.addEventListener('click', () => loadPlayer(block, video, title), { once: true });

  wrapper.append(button);
  block.replaceChildren(wrapper);
}
