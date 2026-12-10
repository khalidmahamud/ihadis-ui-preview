/**
 * iHadis Ramadan Live-Replica Template Hydrator
 * Dynamically hydrates exact live-replica ramadan-country-{lang}.html and
 * ramadan-city-{lang}.html pages with any of the 610 KP-verified CSV templates
 * (Top 20 Countries, Top 100 Cities, or Generic Fallback auto-filled for any
 * clicked country/city on the Ramadan Hub).
 *
 * Runs synchronously before kp-indicator.js (defer) so SEO keyword badges
 * automatically scan the hydrated DOM.
 */
(function () {
  var D = window.IH_RAMADAN_TEMPLATES;
  if (!D) return;

  var path = (window.location.pathname || '').toLowerCase();
  var m = path.match(/ramadan-(country|city)-(bn|en|ar|ur|id)\.html$/);
  if (!m) return;

  var mode = m[1]; // 'country' | 'city'
  var lang = m[2]; // 'bn' | 'en' | 'ar' | 'ur' | 'id'

  var FLAGSHIP_COUNTRY = {
    bn: 'bangladesh',
    en: 'bangladesh',
    ar: 'saudi-arabia',
    ur: 'pakistan',
    id: 'indonesia'
  };
  var FLAGSHIP_CITY = {
    bn: ['bangladesh', 'dhaka'],
    en: ['india', 'hyderabad'],
    ar: ['saudi-arabia', 'riyadh'],
    ur: ['pakistan', 'karachi'],
    id: ['indonesia', 'jakarta']
  };

  var params = new URLSearchParams(window.location.search || '');
  var qCountry = (params.get('country') || '').trim().toLowerCase();
  var qCity = (params.get('city') || '').trim().toLowerCase();
  var qLabel = (params.get('label') || '').trim();

  var countrySlug = qCountry || (mode === 'city' ? FLAGSHIP_CITY[lang][0] : FLAGSHIP_COUNTRY[lang]);
  var citySlug = qCity || (mode === 'city' ? FLAGSHIP_CITY[lang][1] : '');

  function slugToTitle(slug) {
    if (!slug) return '';
    return slug.split('-').map(function (w) {
      if (!w) return '';
      if (w === 'uae') return 'UAE';
      if (w === 'uk') return 'UK';
      if (w === 'usa') return 'USA';
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
  }

  var locCountryName = (D.countryNames && D.countryNames[lang] && D.countryNames[lang][countrySlug]) || '';
  var locCityName = (D.cityNames && D.cityNames[lang] && D.cityNames[lang][citySlug]) || '';
  var countryLabel = locCountryName || ((mode === 'country' && qLabel) ? qLabel : slugToTitle(countrySlug));
  var cityLabel = locCityName || ((mode === 'city' && qLabel) ? qLabel : slugToTitle(citySlug));

  // Sync in-page language switcher links (header dropdown) to preserve country & city across languages (exact live ihadis.com behavior!)
  var langLinks = document.querySelectorAll('a[hreflang]');
  if (langLinks.length > 0) {
    var keepQs = '?country=' + encodeURIComponent(countrySlug) + (mode === 'city' ? '&city=' + encodeURIComponent(citySlug) : '');
    langLinks.forEach(function (a) {
      var h = a.getAttribute('href') || '';
      if (/^ramadan-(country|city)-[a-z]{2}\.html$/i.test(h)) {
        a.setAttribute('href', h + keepQs);
      }
    });
  }

  function fillPlaceholders(str) {
    if (typeof str !== 'string') return str;
    return str
      .replace(/\{country\}/g, countryLabel)
      .replace(/\{city\}/g, cityLabel || countryLabel)
      .replace(/\{timezone\}/g, 'Local Time');
  }

  function cloneAndFill(obj) {
    var out = {};
    for (var k in obj) {
      if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
      var v = obj[k];
      if (v && typeof v === 'object') {
        out[k] = cloneAndFill(v);
      } else {
        out[k] = fillPlaceholders(v);
      }
    }
    return out;
  }

  var tpl = null;
  var isCustom = false;
  if (mode === 'country') {
    var cKey = lang + '|' + countrySlug;
    if (D.countries && D.countries[cKey]) {
      tpl = D.countries[cKey];
      isCustom = true;
    } else if (D.countries && D.countries[lang + '|default']) {
      tpl = cloneAndFill(D.countries[lang + '|default']);
      isCustom = false;
    }
  } else {
    var ciKey = lang + '|' + countrySlug + '|' + citySlug;
    if (D.cities && D.cities[ciKey]) {
      tpl = D.cities[ciKey];
      isCustom = true;
    } else if (D.cities && D.cities[lang + '|default|default']) {
      tpl = cloneAndFill(D.cities[lang + '|default|default']);
      isCustom = false;
    }
  }
  if (!tpl) return;

  // 0. Layout polish: define --container-width & --padding-x cleanly and pad App Download, FAQ+About, and Footer
  if (!document.getElementById('ih-ramadan-layout-fix')) {
    var st = document.createElement('style');
    st.id = 'ih-ramadan-layout-fix';
    st.textContent =
      ':root { --container-width: 1280px; --padding-x: 24px; --padding-y: 56px; }' +
      'header a, header button { white-space: nowrap !important; }' +
      'div[data-nosnippet="true"][class*="mt-"] { margin-top: 56px !important; }' +
      'main div[data-nosnippet="true"] > div[class*="mx-auto"], main > div > section[class*="grid"], footer > div[class*="mx-auto"] {' +
      '  max-width: 1140px !important; margin-inline: auto !important; padding-inline: 28px !important; box-sizing: border-box !important;' +
      '}' +
      'footer { padding-inline: 24px !important; box-sizing: border-box !important; }' +
      'a[href*="prayer-"] { white-space: nowrap !important; max-width: none !important; overflow: visible !important; text-overflow: clip !important; padding-inline: 20px !important; }';
    document.head.appendChild(st);
  }

  // 1. Meta title & description
  if (tpl.meta && tpl.meta.title) document.title = tpl.meta.title;
  if (tpl.meta && tpl.meta.description) {
    var mDesc = document.querySelector('meta[name="description"]');
    if (mDesc) mDesc.setAttribute('content', tpl.meta.description);
  }

  // 2. Hero H1 & subtitle
  var h1 = document.querySelector('h1');
  if (h1 && tpl.hero) {
    if (tpl.hero.h1) h1.textContent = tpl.hero.h1;
    if (tpl.hero.subtitle) {
      var sub = document.getElementById('ih-hero-subtitle');
      if (!sub) {
        sub = document.createElement('p');
        sub.id = 'ih-hero-subtitle';
        sub.className = 'max-w-[740px] text-center text-body text-subtitle-color mt-2';
        h1.insertAdjacentElement('afterend', sub);
      }
      sub.textContent = tpl.hero.subtitle;
    }
  }

  // 3. Breadcrumb update
  var bcNav = document.querySelector('nav[aria-label="Breadcrumb"], nav[aria-label*="bread" i]');
  if (bcNav) {
    var items = bcNav.querySelectorAll('ol > li');
    var links = bcNav.querySelectorAll('a');
    if (links.length >= 1) {
      links[0].setAttribute('href', '../../homepage/live-match/homepage-live-' + lang + '.html');
    }
    if (links.length >= 2) {
      links[1].setAttribute('href', 'ramadan-hub-' + lang + '.html');
    }
    if (mode === 'country') {
      if (items.length > 0) {
        var lastLi = items[items.length - 1];
        if (!lastLi.querySelector('a')) lastLi.textContent = countryLabel;
      }
    } else {
      if (links.length >= 3) {
        links[2].textContent = countryLabel;
        links[2].setAttribute('href', 'ramadan-country-' + lang + '.html?country=' + encodeURIComponent(countrySlug) + '&label=' + encodeURIComponent(countryLabel));
      }
      if (items.length > 0) {
        var lastCityLi = items[items.length - 1];
        if (!lastCityLi.querySelector('a')) lastCityLi.textContent = cityLabel;
      }
    }
  }

  // 4. Calendar section (H2 right above/before the main <table>)
  var mainTable = document.querySelector('main table, table');
  if (mainTable && tpl.ramadan_calendar) {
    var calContainer = mainTable.closest('section') || mainTable.parentElement;
    var calH2 = calContainer ? calContainer.querySelector('h2') : null;
    if (!calH2) {
      // fallback: find second H2 in main
      var allH2 = document.querySelectorAll('main h2');
      if (allH2.length >= 2) calH2 = allH2[1];
    }
    if (calH2) {
      if (tpl.ramadan_calendar.heading) calH2.textContent = tpl.ramadan_calendar.heading;
      if (tpl.ramadan_calendar.intro) {
        var nextP = calH2.nextElementSibling;
        if (nextP && nextP.tagName === 'P') {
          nextP.textContent = tpl.ramadan_calendar.intro;
        } else {
          var p = document.createElement('p');
          p.className = 'text-base text-subtitle-color tablet:text-lg';
          p.textContent = tpl.ramadan_calendar.intro;
          calH2.insertAdjacentElement('afterend', p);
        }
      }
    }
  }

  // Helper: realistic Feb 2027 (Ramadan Day 1) baseline [sehriMin, iftarMin] (minutes from midnight) per country
  var COUNTRY_BASE_TIMES = {
    'bangladesh': [307, 1031],          // 05:07 AM / 05:11 PM
    'pakistan': [328, 1074],            // 05:28 AM / 05:54 PM
    'indonesia': [272, 1096],           // 04:32 AM / 06:16 PM
    'malaysia': [368, 1168],            // 06:08 AM / 07:28 PM
    'turkey': [384, 1114],              // 06:24 AM / 06:34 PM
    'india': [338, 1086],               // 05:38 AM / 06:06 PM
    'saudi-arabia': [314, 1066],        // 05:14 AM / 05:46 PM
    'united-arab-emirates': [336, 1091],// 05:36 AM / 06:11 PM
    'egypt': [312, 1060],               // 05:12 AM / 05:40 PM
    'iraq': [324, 1068],                // 05:24 AM / 05:48 PM
    'qatar': [302, 1046],               // 05:02 AM / 05:26 PM
    'united-states': [342, 1044],       // 05:42 AM / 05:24 PM
    'united-kingdom': [345, 1026],      // 05:45 AM / 05:06 PM
    'canada': [358, 1052],              // 05:58 AM / 05:32 PM
    'australia': [298, 1188],           // 04:58 AM / 07:48 PM
    'france': [382, 1080],              // 06:22 AM / 06:00 PM
    'germany': [354, 1030],             // 05:54 AM / 05:10 PM
    'russia': [376, 1042],              // 06:16 AM / 05:22 PM
    'spain': [405, 1122],               // 06:45 AM / 06:42 PM
    'italy': [348, 1056]                // 05:48 AM / 05:36 PM
  };
  function fmt12(mins) {
    var h24 = Math.floor(mins / 60) % 24;
    var mm = mins % 60;
    var ap = h24 >= 12 ? 'PM' : 'AM';
    var h12 = h24 % 12; if (h12 === 0) h12 = 12;
    return (h12 < 10 ? '0' : '') + h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap;
  }
  function fmtDur(sMin, iMin) {
    var d = iMin - sMin;
    var hh = Math.floor(d / 60);
    var mm = d % 60;
    return hh + ' hours ' + (mm < 10 ? '0' : '') + mm + ' minutes';
  }
  var baseTimes = COUNTRY_BASE_TIMES[countrySlug] || [330, 1065];

  // 5. Country page: dynamically hydrate city table rows when viewing a non-flagship country
  if (mode === 'country' && mainTable && countrySlug !== FLAGSHIP_COUNTRY[lang]) {
    var tbody = mainTable.querySelector('tbody');
    if (tbody) {
      var sampleTr = tbody.querySelector('tr');
      var matchingCities = (D.cityList || []).filter(function (c) {
        return c.indexOf(countrySlug + '|') === 0;
      });
      if (sampleTr) {
        var trTemplate = sampleTr.cloneNode(true);
        tbody.innerHTML = '';
        if (matchingCities.length > 0) {
          matchingCities.forEach(function (pair, idx) {
            var cSlug = pair.split('|')[1];
            var cName = (D.cityNames && D.cityNames[lang] && D.cityNames[lang][cSlug]) || slugToTitle(cSlug);
            var tr = trTemplate.cloneNode(true);
            var a = tr.querySelector('a');
            if (a) {
              a.textContent = cName;
              a.setAttribute('href', 'ramadan-city-' + lang + '.html?country=' + encodeURIComponent(countrySlug) + '&city=' + encodeURIComponent(cSlug) + '&label=' + encodeURIComponent(cName));
              a.setAttribute('title', cName + ' Ramadan Calendar 2027');
              a.setAttribute('aria-label', cName + ' Ramadan Calendar 2027');
              a.removeAttribute('target');
            }
            // Apply realistic country baseline + subtle per-city minute offset
            var sOff = (idx * 3) % 11;
            var iOff = (idx * 2) % 9;
            var sM = baseTimes[0] + sOff;
            var iM = baseTimes[1] + iOff;
            var tds = tr.querySelectorAll('td');
            if (tds.length >= 2) {
              tds[0].textContent = fmt12(sM);
              tds[1].textContent = fmt12(iM);
              if (tds.length >= 3 && lang === 'en') tds[2].textContent = fmtDur(sM, iM);
            }
            tbody.appendChild(tr);
          });
        } else {
          var tr = trTemplate.cloneNode(true);
          var a = tr.querySelector('a');
          if (a) {
            a.textContent = countryLabel + ' (Capital / Main City)';
            a.setAttribute('href', 'ramadan-city-' + lang + '.html?country=' + encodeURIComponent(countrySlug) + '&city=main-city&label=' + encodeURIComponent(countryLabel));
            a.removeAttribute('target');
          }
          var tds = tr.querySelectorAll('td');
          if (tds.length >= 2) {
            tds[0].textContent = fmt12(baseTimes[0]);
            tds[1].textContent = fmt12(baseTimes[1]);
            if (tds.length >= 3 && lang === 'en') tds[2].textContent = fmtDur(baseTimes[0], baseTimes[1]);
          }
          tbody.appendChild(tr);
        }
      }
    }
  }

  // 6. Dua section (H2 right above the 4-card grid of Duas)
  var allMainH2s = Array.prototype.slice.call(document.querySelectorAll('main h2'));
  var duaH2 = null;
  for (var i = 0; i < allMainH2s.length; i++) {
    var t = (allMainH2s[i].textContent || '').toLowerCase();
    if (t.indexOf('dua') !== -1 || t.indexOf('doa') !== -1 || t.indexOf('দোয়া') !== -1 || t.indexOf('دعاء') !== -1 || t.indexOf('دعائیں') !== -1 || t.indexOf('أدعية') !== -1 || t.indexOf('الأدعية') !== -1 || t.indexOf('دعا') !== -1) {
      duaH2 = allMainH2s[i];
      break;
    }
  }
  if (duaH2 && tpl.ramadan_dua) {
    if (tpl.ramadan_dua.heading) duaH2.textContent = tpl.ramadan_dua.heading;
    if (tpl.ramadan_dua.intro) {
      var duaIntro = document.getElementById('ih-dua-intro');
      if (!duaIntro) {
        duaIntro = document.createElement('p');
        duaIntro.id = 'ih-dua-intro';
        duaIntro.className = 'text-body text-subtitle-color';
        duaIntro.style.cssText = 'margin:6px 0 14px;display:block;width:100%;';
        var duaParent = duaH2.parentElement;
        if (duaParent && duaParent.tagName === 'DIV') {
          duaParent.style.flexDirection = 'column';
          duaParent.style.alignItems = 'flex-start';
          duaParent.style.gap = '6px';
        }
        duaH2.insertAdjacentElement('afterend', duaIntro);
      }
      duaIntro.textContent = tpl.ramadan_dua.intro;
    }
  }

  // 7. City page: dynamically hydrate Nearby Cities cards when viewing a non-flagship city
  if (mode === 'city' && (countrySlug !== FLAGSHIP_CITY[lang][0] || citySlug !== FLAGSHIP_CITY[lang][1])) {
    var siblingCities = (D.cityList || []).filter(function (c) {
      return c.indexOf(countrySlug + '|') === 0 && c !== (countrySlug + '|' + citySlug);
    });
    // Find links pointing to ramadan-city- inside main
    var nearbyLinks = Array.prototype.slice.call(document.querySelectorAll('main a[href*="ramadan-city-"]'));
    if (nearbyLinks.length > 0 && siblingCities.length > 0) {
      var parentGrid = nearbyLinks[0].parentElement;
      if (parentGrid) {
        var sampleCard = nearbyLinks[0].cloneNode(true);
        // Replace existing sibling links in that container
        nearbyLinks.forEach(function (el) {
          if (el.parentElement === parentGrid) el.remove();
        });
        siblingCities.slice(0, 12).forEach(function (pair) {
          var sSlug = pair.split('|')[1];
          var sName = slugToTitle(sSlug);
          var card = sampleCard.cloneNode(true);
          card.setAttribute('href', 'ramadan-city-' + lang + '.html?country=' + encodeURIComponent(countrySlug) + '&city=' + encodeURIComponent(sSlug) + '&label=' + encodeURIComponent(sName));
          card.removeAttribute('target');
          var titleEl = card.querySelector('h3, h4, span, p, div');
          if (titleEl) {
            titleEl.textContent = sName;
          } else {
            card.textContent = sName;
          }
          parentGrid.appendChild(card);
        });
      }
    }
  }

  // 8. FAQ section (<details> accordions — find the true FAQ parent container with >=3 <details>!)
  var allDetails = Array.prototype.slice.call(document.querySelectorAll('details'));
  var faqParent = null;
  var faqDetails = [];
  if (allDetails.length > 0) {
    var byParent = new Map();
    allDetails.forEach(function (d) {
      var p = d.parentElement;
      if (!p) return;
      if (!byParent.has(p)) byParent.set(p, []);
      byParent.get(p).push(d);
    });
    byParent.forEach(function (arr, p) {
      if (arr.length > faqDetails.length) {
        faqDetails = arr;
        faqParent = p;
      }
    });
  }
  if (faqParent && faqDetails.length > 0 && tpl.faq) {
    var sampleDetail = faqDetails[0].cloneNode(true);
    var faqs = [];
    for (var fi = 1; fi <= 12; fi++) {
      var qv = tpl.faq['q' + fi];
      var av = tpl.faq['a' + fi];
      if (qv && av) faqs.push([qv, av]);
    }

    if (faqs.length > 0) {
      faqDetails.forEach(function (d) { d.remove(); });
      faqs.forEach(function (pair, idx) {
        var d = sampleDetail.cloneNode(true);
        if (idx === 0) d.setAttribute('open', '');
        else d.removeAttribute('open');
        var sum = d.querySelector('summary');
        if (sum) {
          sum.classList.remove('justify-end');
          sum.classList.add('justify-between');
          sum.style.justifyContent = 'space-between';
          sum.style.textAlign = 'start';
        }
        var qEl = d.querySelector('summary h3, summary span, summary');
        if (qEl) {
          qEl.textContent = pair[0];
          qEl.style.flex = '1 1 auto';
          qEl.style.textAlign = 'start';
        }
        var ansEl = sum ? sum.nextElementSibling : null;
        if (ansEl) {
          var ansP = ansEl.querySelector('p');
          if (ansP) ansP.textContent = pair[1];
          else ansEl.textContent = pair[1];
        }
        faqParent.appendChild(d);
      });
    }
  }

  // 9. About / Overview section (ONLY the bottom About card — NEVER Hero Sehri/Iftar cards!)
  var aboutBox = document.querySelector('div.space-y-4.bg-card-bg.p-5');
  if (aboutBox && tpl.overview) {
    var aboutSec = aboutBox.closest('section') || aboutBox.parentElement;
    var aboutH2 = aboutSec ? aboutSec.querySelector('h2') : null;
    if (aboutH2 && tpl.overview.heading) {
      aboutH2.textContent = tpl.overview.heading;
    }
    aboutBox.innerHTML = '';
    function appendParas(container, text) {
      if (!text) return;
      String(text).split(/\n\n+/).forEach(function (chunk) {
        var c = chunk.trim();
        if (!c) return;
        var p = document.createElement('p');
        p.textContent = c;
        container.appendChild(p);
      });
    }
    appendParas(aboutBox, tpl.overview.body);
    if (tpl.city_content && tpl.city_content.heading) {
      var h3 = document.createElement('h3');
      h3.className = 'text-heading-6 font-bold text-pure-color pt-2';
      h3.textContent = tpl.city_content.heading;
      aboutBox.appendChild(h3);
    }
    appendParas(aboutBox, tpl.city_content && tpl.city_content.body);
  }

  // 9b. Sync Hero & Nearby Cities location names separately (city -> cityLabel, country -> countryLabel!)
  var FLAGSHIP_PAIRS = {
    en: { oldCountry: ['Bangladesh', 'BANGLADESH'], oldCity: ['Hyderabad', 'HYDERABAD'], oldCityCountry: ['India', 'INDIA'] },
    bn: { oldCountry: ['বাংলাদেশ'], oldCity: ['ঢাকা'], oldCityCountry: ['বাংলাদেশ'] },
    ar: { oldCountry: ['المملكة العربية السعودية', 'السعودية'], oldCity: ['الرياض'], oldCityCountry: ['السعودية'] },
    ur: { oldCountry: ['پاکستان'], oldCity: ['کراچی'], oldCityCountry: ['پاکستان'] },
    id: { oldCountry: ['Indonesia', 'INDONESIA'], oldCity: ['Jakarta', 'JAKARTA'], oldCityCountry: ['Indonesia', 'INDONESIA'] }
  };
  var isNonFlagship = (mode === 'country' && countrySlug !== FLAGSHIP_COUNTRY[lang]) ||
                      (mode === 'city' && (countrySlug !== FLAGSHIP_CITY[lang][0] || citySlug !== FLAGSHIP_CITY[lang][1]));
  if (isNonFlagship) {
    var fp = FLAGSHIP_PAIRS[lang];
    var enCountryArt = (lang === 'en' && (countryLabel === 'United Kingdom' || countryLabel === 'United States' || countryLabel === 'UAE'))
      ? ('the ' + countryLabel) : countryLabel;
    var pairs = [];
    if (mode === 'city') {
      (fp.oldCity || []).forEach(function (o) {
        pairs.push([o, (o === o.toUpperCase() && /[A-Z]/.test(o)) ? cityLabel.toUpperCase() : cityLabel]);
      });
      (fp.oldCityCountry || []).forEach(function (o) {
        pairs.push([o, (o === o.toUpperCase() && /[A-Z]/.test(o)) ? countryLabel.toUpperCase() : countryLabel]);
      });
    } else {
      if (lang === 'en') {
        pairs.push(['In Bangladesh', 'in ' + enCountryArt]);
        pairs.push(['in Bangladesh', 'in ' + enCountryArt]);
      }
      (fp.oldCountry || []).forEach(function (o) {
        pairs.push([o, (o === o.toUpperCase() && /[A-Z]/.test(o)) ? countryLabel.toUpperCase() : countryLabel]);
      });
    }
    var mainRoot = document.querySelector('main') || document.body;
    var walker = document.createTreeWalker(mainRoot, NodeFilter.SHOW_TEXT, null, false);
    var tn;
    while ((tn = walker.nextNode())) {
      var pe = tn.parentElement;
      if (!pe || pe.closest('#ih-tpl-bar') || pe.closest('nav') || pe.closest('script') || pe.closest('style')) continue;
      if (pe.closest('div.space-y-4.bg-card-bg.p-5') || pe.closest('details')) continue;
      var val = tn.nodeValue;
      if (!val || !val.trim()) continue;
      var updated = val;
      pairs.forEach(function (pr) {
        if (updated.indexOf(pr[0]) !== -1) {
          updated = updated.split(pr[0]).join(pr[1]);
        }
      });
      if (updated !== val) tn.nodeValue = updated;
    }
    // Update Hero Sehri/Iftar displayed time cards to match country baseline
    if (lang === 'en') {
      var heroTimes = Array.prototype.slice.call(document.querySelectorAll('main p, main div')).filter(function (el) {
        return el.children.length === 0 && /^\d{2}:\d{2}\s*(AM|PM)$/.test((el.textContent || '').trim());
      });
      if (heroTimes.length >= 2) {
        heroTimes[0].textContent = fmt12(baseTimes[0]);
        heroTimes[1].textContent = fmt12(baseTimes[1]);
      }
    }
    // Also update #cities links, Prayer Times CTA links & aria-labels
    document.querySelectorAll('a[href*="#cities"]').forEach(function (a) {
      a.setAttribute('href', 'ramadan-country-' + lang + '.html?country=' + encodeURIComponent(countrySlug) + '#cities');
    });
    document.querySelectorAll('a[href*="/countries/"]').forEach(function (a) {
      a.setAttribute('href', '../../prayer/live-match/prayer-' + mode + '-' + lang + '.html');
      a.removeAttribute('target');
    });
    if (mode === 'city') {
      document.querySelectorAll('a[href*="city=' + FLAGSHIP_CITY[lang][1] + '"]').forEach(function (a) {
        a.setAttribute('href', 'ramadan-city-' + lang + '.html?country=' + encodeURIComponent(countrySlug) + '&city=' + encodeURIComponent(citySlug));
      });
    }
    document.querySelectorAll('[aria-label]').forEach(function (el) {
      var al = el.getAttribute('aria-label') || '';
      var nAl = al;
      pairs.forEach(function (pr) {
        if (nAl.indexOf(pr[0]) !== -1) nAl = nAl.split(pr[0]).join(pr[1]);
      });
      if (nAl !== al) el.setAttribute('aria-label', nAl);
    });
  }

  // 9c. Normalize Bangla Hero Sehri & Iftar card headings (replace FULL heading element to avoid split-node duplication!) + table notes
  if (lang === 'bn') {
    function bnLocJs(name) {
      if (!name || !/[\u0980-\u09FF]/.test(name)) return '';
      var last = name.charAt(name.length - 1);
      if (last === 'া') return name + 'য়';
      if (last === 'ি' || last === 'ী' || last === 'ু' || last === 'ূ' || last === 'ে' || last === 'ো') return name + 'তে';
      if (last === 'ই') return name + 'য়ে';
      return name + 'ে';
    }
    var bnTarget = mode === 'city' ? cityLabel : countryLabel;
    var bnLocName = bnLocJs(bnTarget);
    var sehriCardTxt = bnLocName ? ('আজ ' + bnLocName + ' সেহরির শেষ সময়') : ('আজকের সেহরির শেষ সময় (' + bnTarget + ')');
    var iftarCardTxt = bnLocName ? ('আজ ' + bnLocName + ' ইফতারের সময়') : ('আজকের ইফতারের সময় (' + bnTarget + ')');

    var bnHeroRoot = (h1 && (h1.closest('section') || h1.parentElement.parentElement)) || document.querySelector('main');
    if (bnHeroRoot) {
      // Find leaf-like heading/label elements (<p>, <div>, <span>, <h3>) whose combined text matches the old Sehri/Iftar card header
      Array.prototype.slice.call(bnHeroRoot.querySelectorAll('p, h3, h4, div')).forEach(function (el) {
        if (el.closest('#ih-tpl-bar') || el.closest('nav') || el.closest('h1') || el.id === 'ih-hero-subtitle') return;
        if (el.querySelector('div, p, h1, h2, h3, table')) return; // only card label containers
        var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!t || t.length > 75) return;
        var svg = el.querySelector('svg');
        if (/সেহরি/.test(t) && /শেষ/.test(t) && /সময়/.test(t)) {
          el.textContent = sehriCardTxt;
          if (svg) el.insertBefore(svg, el.firstChild);
        } else if (/ইফতার/.test(t) && (/শুরু\s*হবে/.test(t) || /ইফতারের\s*সময়/.test(t)) && t.indexOf('বাকি') === -1) {
          el.textContent = iftarCardTxt;
          if (svg) el.insertBefore(svg, el.firstChild);
        }
      });
    }
    // Also polish static Bangla table subheading & footnote
    Array.prototype.slice.call(document.querySelectorAll('main p')).forEach(function (p) {
      var t = (p.textContent || '').replace(/\s+/g, ' ').trim();
      if (t.indexOf('রমজানের প্রথম দিনের সময়') !== -1) {
        p.textContent = t.replace('রমজানের প্রথম দিনের সময়', 'প্রথম রমজানের সময়সূচি');
      } else if (t.indexOf('সেহরির শেষ সময় ফজর শুরুর সময়') !== -1) {
        p.textContent = 'ফজরের ওয়াক্ত শুরু হওয়ার সাথে সাথেই সেহরির সময় শেষ হয়, আর সূর্যাস্তের সময় অর্থাৎ মাগরিবের ওয়াক্তে ইফতার শুরু হয়। শহরভেদে সময়ে কয়েক মিনিটের তারতম্য হতে পারে। তারিখগুলো সম্ভাব্য; স্থানীয়ভাবে চাঁদ দেখার ঘোষণার পর চূড়ান্ত তারিখ নির্ধারিত হবে।';
      }
    });
  }

  // 10. Subtle template switcher bar placed cleanly ABOVE Breadcrumb (below fixed header, zero overlap!)
  var mainEl = document.querySelector('main');
  if (mainEl && !document.getElementById('ih-tpl-bar')) {
    var bar = document.createElement('div');
    bar.id = 'ih-tpl-bar';
    bar.setAttribute('data-no-kp', 'true');
    bar.style.cssText = 'width:100%;max-width:1040px;margin:0 auto 14px;padding:8px 14px;border-radius:12px;background:#0f172a;color:#f8fafc;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font:500 12.5px/1.3 Poppins,system-ui,sans-serif;box-shadow:0 4px 14px rgba(15,23,42,.12);position:relative;z-index:5;';

    var badgeBg = isCustom ? '#15803d' : '#b45309';
    var badgeTxt = isCustom
      ? (mode === 'country' ? 'Custom Top-20 Country Template' : 'Custom Top-100 City Template')
      : ('Generic Fallback Template (auto-filled for ' + (mode === 'city' ? cityLabel : countryLabel) + ')');

    var left = document.createElement('div');
    left.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;';
    left.innerHTML =
      '<a href="ramadan-hub-' + lang + '.html" style="color:#94a3b8;text-decoration:none;font-weight:600;">&larr; Ramadan Hub</a>' +
      '<span style="color:#475569;">|</span>' +
      '<span style="background:' + badgeBg + ';color:#fff;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:600;">' + badgeTxt + '</span>' +
      '<span style="color:#cbd5e1;font-size:11.5px;">section_id=2 · site_id=1 · template_id=1</span>';

    var right = document.createElement('div');
    right.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;';

    var sel = document.createElement('select');
    sel.setAttribute('aria-label', 'Switch Template Location');
    sel.style.cssText = 'background:#1e293b;color:#f8fafc;border:1px solid #334155;border-radius:999px;padding:4px 10px;font:600 12px/1.2 Poppins,sans-serif;cursor:pointer;';

    var list = mode === 'country' ? (D.countryList || []) : (D.cityList || []);
    var currentVal = mode === 'country' ? countrySlug : (countrySlug + '|' + citySlug);
    if (!isCustom) {
      var curOpt = document.createElement('option');
      curOpt.value = currentVal;
      curOpt.textContent = (mode === 'city' ? (countryLabel + ' / ' + cityLabel) : countryLabel) + ' (Generic)';
      curOpt.selected = true;
      sel.appendChild(curOpt);
    }
    list.forEach(function (item) {
      if (item === 'default' || item === 'default|default') return;
      var opt = document.createElement('option');
      opt.value = item;
      opt.textContent = mode === 'city'
        ? item.split('|').map(slugToTitle).join(' / ')
        : slugToTitle(item);
      if (item === currentVal) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', function () {
      var v = sel.value;
      if (mode === 'country') {
        window.location.href = 'ramadan-country-' + lang + '.html?country=' + encodeURIComponent(v) + '&label=' + encodeURIComponent(slugToTitle(v));
      } else {
        var parts = v.split('|');
        window.location.href = 'ramadan-city-' + lang + '.html?country=' + encodeURIComponent(parts[0]) + '&city=' + encodeURIComponent(parts[1]) + '&label=' + encodeURIComponent(slugToTitle(parts[1]));
      }
    });

    var expLink = document.createElement('a');
    expLink.href = '../template-explorer.html?mode=' + mode + '&lang=' + lang + '&loc=' + encodeURIComponent(isCustom ? currentVal : (mode === 'city' ? 'default|default' : 'default'));
    expLink.style.cssText = 'color:#86efac;text-decoration:none;font-weight:600;font-size:12px;';
    expLink.textContent = 'CSV Explorer ↗';

    right.appendChild(sel);
    right.appendChild(expLink);
    bar.appendChild(left);
    bar.appendChild(right);
    if (bcNav) {
      bcNav.insertAdjacentElement('beforebegin', bar);
    } else if (h1) {
      h1.insertAdjacentElement('beforebegin', bar);
    } else {
      bar.style.marginTop = '88px';
      mainEl.insertAdjacentElement('afterbegin', bar);
    }
  }
})();
