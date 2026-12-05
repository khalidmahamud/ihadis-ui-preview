(function(){
  if (window.__ihUIInit) return;
  window.__ihUIInit = true;
  window.ihToast = function(msg) {
    var el = document.getElementById('ih-ui-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ih-ui-toast';
      el.className = 'ih-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(window.__ihToastT);
    window.__ihToastT = setTimeout(function(){ el.classList.remove('show'); }, 2400);
  };
  window.ihCopyText = function(txt, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function(){ window.ihToast(msg || 'Copied!'); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = txt; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); window.ihToast(msg || 'Copied!'); } catch(e){}
      document.body.removeChild(ta);
    }
  };
  window.ihDownloadCard = function(opts) {
    var w = opts.ratio === 'story' ? 1080 : 1080;
    var h = opts.ratio === 'story' ? 1920 : 1080;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    var theme = opts.theme || 'emerald';
    var palettes = {
      emerald:   { bg1: '#183f1c', bg2: '#2f6a31', fg: '#ffffff', acc: '#cde9c6', sub: '#d8eed3', box: 'rgba(255,255,255,0.09)' },
      parchment: { bg1: '#faf3e3', bg2: '#efe3c6', fg: '#2b2419', acc: '#428038', sub: '#5c4f3c', box: 'rgba(66,128,56,0.08)' },
      midnight:  { bg1: '#0f1814', bg2: '#1b2d24', fg: '#eef6ef', acc: '#7ad66d', sub: '#b4c9bc', box: 'rgba(122,214,109,0.10)' }
    };
    var p = palettes[theme] || palettes.emerald;
    var grd = ctx.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, p.bg1); grd.addColorStop(1, p.bg2);
    ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);
    // Decorative border frame
    ctx.strokeStyle = p.acc; ctx.globalAlpha = 0.28; ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, w - 96, h - 96);
    ctx.globalAlpha = 1;
    // Badge
    ctx.fillStyle = p.box;
    var bw = 380, bh = 58, bx = (w - bw) / 2, by = h === 1920 ? 180 : 96;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 29); ctx.fill();
    ctx.fillStyle = p.acc; ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(opts.badge || 'iHadis.com', w / 2, by + 38);
    // Arabic / Heading text
    function wrapText(text, x, y, maxW, lineH, font, color) {
      ctx.font = font; ctx.fillStyle = color; ctx.textAlign = 'center';
      var words = (text || '').split(/\s+/), line = '', curY = y;
      for (var i = 0; i < words.length; i++) {
        var test = line + (line ? ' ' : '') + words[i];
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, x, curY); line = words[i]; curY += lineH;
        } else { line = test; }
      }
      if (line) { ctx.fillText(line, x, curY); curY += lineH; }
      return curY;
    }
    var curY = by + (h === 1920 ? 180 : 120);
    if (opts.arabic) {
      curY = wrapText(opts.arabic, w / 2, curY, w - 180, 74, 'bold 46px serif', p.fg) + 40;
    }
    if (opts.body) {
      curY = wrapText(opts.body, w / 2, curY, w - 190, 56, '600 34px system-ui, sans-serif', p.fg) + 32;
    }
    if (opts.ref) {
      wrapText(opts.ref, w / 2, curY + 12, w - 200, 42, '600 26px system-ui, sans-serif', p.acc);
    }
    // Footer watermark
    ctx.fillStyle = p.sub; ctx.font = '600 24px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('ihadis.com  •  Al Hadith (IRD Foundation)', w / 2, h - 92);
    var a = document.createElement('a');
    a.download = (opts.filename || 'ihadis-card') + '-' + opts.ratio + '.png';
    a.href = c.toDataURL('image/png');
    a.click();
    window.ihToast(opts.doneMsg || 'PNG card downloaded!');
  };
  window.ihDownloadICS = function(filename, events) {
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//iHadis.com//Ramadan 2027//EN', 'CALSCALE:GREGORIAN'];
    events.forEach(function(ev, idx){
      lines.push('BEGIN:VEVENT');
      lines.push('UID:ihadis-2027-' + idx + '@ihadis.com');
      lines.push('DTSTART;VALUE=DATE:' + ev.date);
      lines.push('DTEND;VALUE=DATE:' + ev.endDate);
      lines.push('SUMMARY:' + ev.title);
      lines.push('DESCRIPTION:' + (ev.desc || 'iHadis.com Ramadan 2027 Reminder'));
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    var blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
    window.ihToast('Calendar (.ics) downloaded!');
  };
})();
