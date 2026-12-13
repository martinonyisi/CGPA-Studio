/* CGPA Studio v2.0.0 — UI. Maths lives in calc.js (window.CgpaCalc). */
(function () {
  'use strict';
  var C = window.CgpaCalc;
  var STORE_KEY = 'cgpa-studio-v2';
  var $ = function (id) { return document.getElementById(id); };

  function uid() { return 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function blankCourse() { return { id: uid(), name: '', units: 3, grade: 'A', score: '' }; }
  function blankSemester(n) {
    return { id: uid(), name: 'Semester ' + n, courses: [blankCourse(), blankCourse(), blankCourse()] };
  }
  function sampleState() {
    return {
      scale: '5.0', mode: 'grade', sample: true,
      prev: { cgpa: '', units: '' },
      semesters: [
        { id: uid(), name: '100 Level — First Semester (sample)', courses: [
          { id: uid(), name: 'MTH 101 — General Mathematics I', units: 3, grade: 'A', score: 78 },
          { id: uid(), name: 'PHY 101 — General Physics I', units: 2, grade: 'B', score: 64 },
          { id: uid(), name: 'GST 101 — Use of English I', units: 2, grade: 'C', score: 55 },
          { id: uid(), name: 'CHM 101 — General Chemistry I', units: 3, grade: 'A', score: 81 }
        ]},
        { id: uid(), name: '100 Level — Second Semester (sample)', courses: [
          { id: uid(), name: 'MTH 102 — General Mathematics II', units: 3, grade: 'B', score: 66 },
          { id: uid(), name: 'CSC 102 — Introduction to Computing', units: 3, grade: 'B', score: 62 },
          { id: uid(), name: 'GST 102 — Nigerian Peoples & Culture', units: 2, grade: 'A', score: 84 }
        ]}
      ]
    };
  }
  function freshState() {
    return { scale: state ? state.scale : '5.0', mode: state ? state.mode : 'grade',
             sample: false, prev: { cgpa: '', units: '' }, semesters: [blankSemester(1)] };
  }

  var state = null;
  try {
    var saved = localStorage.getItem(STORE_KEY);
    if (saved) state = JSON.parse(saved);
  } catch (e) { state = null; }
  if (!state || !Array.isArray(state.semesters) || !state.semesters.length) state = sampleState();

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
  }

  /* ---------- rendering ---------- */
  function gradeOptions(selected) {
    return C.SCALES[state.scale].grades.map(function (g) {
      return '<option value="' + g.letter + '"' + (g.letter === selected ? ' selected' : '') + '>' +
             g.letter + ' (' + g.point + ')</option>';
    }).join('');
  }

  function renderSemesters() {
    var wrap = $('semesters');
    wrap.innerHTML = state.semesters.map(function (sem, si) {
      var rows = sem.courses.map(function (course, ci) {
        var result = state.mode === 'score'
          ? '<input type="number" inputmode="numeric" min="0" max="100" step="1" placeholder="0–100" ' +
            'value="' + esc(course.score) + '" data-field="score" aria-label="Score percent for course ' + (ci + 1) + '">'
          : '<select data-field="grade" aria-label="Grade for course ' + (ci + 1) + '">' + gradeOptions(course.grade) + '</select>';
        return '<div class="course-row" data-sem="' + si + '" data-course="' + ci + '">' +
          '<input type="text" value="' + esc(course.name) + '" data-field="name" placeholder="Course code / title" aria-label="Course name">' +
          '<input type="number" inputmode="decimal" min="0" step="0.5" value="' + esc(course.units) + '" data-field="units" aria-label="Credit units">' +
          result +
          '<button type="button" class="remove-btn" data-action="remove-course" aria-label="Remove course">×</button>' +
        '</div>';
      }).join('');
      return '<div class="semester" data-sem="' + si + '">' +
        '<div class="semester-head">' +
          '<input type="text" value="' + esc(sem.name) + '" data-field="sem-name" aria-label="Semester name">' +
          '<span class="semester-gpa" id="semGpa' + si + '">GPA —</span>' +
          '<button type="button" class="btn btn-ghost btn-small danger" data-action="remove-semester">Remove</button>' +
        '</div>' +
        '<div class="course-row" aria-hidden="true"><span class="row-head">Course</span>' +
        '<span class="row-head">Units</span><span class="row-head">' +
        (state.mode === 'score' ? 'Score %' : 'Grade') + '</span><span></span></div>' +
        rows +
        '<button type="button" class="btn btn-ghost btn-small add-course" data-action="add-course">+ Add course</button>' +
      '</div>';
    }).join('');

    var gn = $('gnSemester');
    var prevChoice = gn.value;
    gn.innerHTML = state.semesters.map(function (sem, si) {
      return '<option value="' + si + '">' + esc(sem.name || ('Semester ' + (si + 1))) + '</option>';
    }).join('');
    if (prevChoice && state.semesters[Number(prevChoice)]) gn.value = prevChoice;
  }

  function renderScaleGuide() {
    var scale = C.SCALES[state.scale];
    var gradeRows = scale.grades.map(function (g, i) {
      var top = i === 0 ? 100 : scale.grades[i - 1].min - 1;
      return '<tr><td>' + g.min + '–' + top + '</td><td><strong>' + g.letter + '</strong></td><td>' + g.point.toFixed(1) + '</td></tr>';
    }).join('');
    var classRows = scale.classes.map(function (cl, i) {
      var top = i === 0 ? scale.max.toFixed(2) : (scale.classes[i - 1].min - 0.01).toFixed(2);
      return '<tr><td>' + cl.min.toFixed(2) + '–' + top + '</td><td>' + esc(cl.name) + '</td></tr>';
    }).join('');
    $('scaleGuide').innerHTML =
      '<h3>' + state.scale + ' scale — score to grade point</h3>' +
      '<table><thead><tr><th>Score %</th><th>Grade</th><th>Grade point</th></tr></thead><tbody>' + gradeRows + '</tbody></table>' +
      '<h3>Class of degree</h3>' +
      '<table><thead><tr><th>CGPA range</th><th>Class</th></tr></thead><tbody>' + classRows + '</tbody></table>';

    $('quickTargets').innerHTML = scale.classes.slice(0, 4).map(function (cl) {
      return '<button type="button" class="btn" data-target="' + cl.min + '">' +
             esc(cl.name.replace(/\s*\(.*\)/, '')) + ' ' + cl.min.toFixed(2) + '</button>';
    }).join('');
  }

  function totals() {
    return C.cumulative(state.semesters, state.prev, state.scale, state.mode);
  }

  function updateSummary() {
    var t = totals();
    $('cgpaValue').textContent = C.fmt(t.cgpa, 2);
    var cls = C.classOfDegree(t.cgpa, state.scale);
    $('cgpaClass').textContent = cls || 'Add courses to see your class of degree';
    var next = t.cgpa !== null ? C.nextClassTarget(t.cgpa, state.scale) : null;
    $('cgpaNext').textContent = t.cgpa === null ? '' :
      (next ? 'Next boundary: ' + next.name + ' at ' + next.min.toFixed(2) +
              ' (' + (next.min - t.cgpa).toFixed(2) + ' away) — see the target planner below.'
            : 'You are in the top class band. Keep it there.');
    $('statUnits').textContent = trimNum(t.units);
    $('statSemesters').textContent = state.semesters.length;
    $('statCourses').textContent = t.perSemester.reduce(function (a, s) { return a + s.counted; }, 0);
    $('statScale').textContent = state.scale;
    t.perSemester.forEach(function (st, si) {
      var el = $('semGpa' + si);
      if (el) el.textContent = 'GPA ' + C.fmt(st.gpa, 2) + ' · ' + trimNum(st.units) + ' units';
    });
    $('sampleBanner').hidden = !state.sample;
    updatePlanner(t);
    updateGradeNeeded();
  }
  function trimNum(n) { return String(Math.round(n * 100) / 100); }

  /* ---------- planner ---------- */
  function updatePlanner(t) {
    t = t || totals();
    var box = $('plannerResult');
    var target = parseFloat($('targetCgpa').value);
    var directUnits = parseFloat($('targetUnits').value);
    var sems = parseFloat($('targetSemesters').value);
    var perSem = parseFloat($('targetUnitsPerSem').value);
    var remaining = isFinite(directUnits) && directUnits > 0 ? directUnits
      : (isFinite(sems) && isFinite(perSem) ? sems * perSem : NaN);
    if (!isFinite(target) || !isFinite(remaining) || remaining <= 0) {
      box.textContent = 'Enter a target CGPA and your remaining units to see the plan.';
      return;
    }
    if (target > C.SCALES[state.scale].max) {
      box.innerHTML = '<span class="bad">That target is above the ' + state.scale +
        ' scale maximum.</span> Enter a target up to ' + state.scale + '.';
      return;
    }
    var plan = C.targetPlan(t.weighted, t.units, remaining, target, state.scale);
    var perSemText = isFinite(sems) && sems > 0 && !(isFinite(directUnits) && directUnits > 0)
      ? ' across your ' + trimNum(sems) + ' remaining semester(s)' : '';
    var html = 'Current: <strong>' + C.fmt(t.cgpa, 2) + '</strong> over ' + trimNum(t.units) +
      ' units. Target: <strong>' + target.toFixed(2) + '</strong> with ' + trimNum(remaining) +
      ' units left' + perSemText + '.<br>';
    if (plan.status === 'secured') {
      html += '<span class="good">Already secured.</span> Even with the lowest grades from here, ' +
        'your CGPA cannot fall below ' + C.fmt(plan.minCgpa, 2) + '.';
    } else if (plan.status === 'impossible') {
      html += '<span class="bad">Not reachable from here.</span> It would need an average GPA of ' +
        C.fmt(plan.required, 2) + ', above the ' + state.scale + ' maximum. The highest CGPA still ' +
        'possible is <strong class="big">' + C.fmt(plan.maxCgpa, 2) + '</strong> (' +
        esc(C.classOfDegree(plan.maxCgpa, state.scale) || '') + ') with straight top grades.';
    } else {
      html += 'You need an average GPA of <strong class="big">' + C.fmt(plan.required, 2) +
        '</strong> in every remaining semester. Highest possible CGPA: ' + C.fmt(plan.maxCgpa, 2) +
        '; lowest: ' + C.fmt(plan.minCgpa, 2) + '.';
    }
    box.innerHTML = html;
  }

  /* ---------- grade needed ---------- */
  function updateGradeNeeded() {
    var box = $('gnResult');
    var si = Number($('gnSemester').value || 0);
    var sem = state.semesters[si];
    var units = parseFloat($('gnUnits').value);
    var desired = parseFloat($('gnDesired').value);
    if (!sem || !isFinite(units) || units <= 0 || !isFinite(desired)) {
      box.textContent = 'Choose a semester with some results entered, then fill in the two boxes.';
      return;
    }
    var st = C.semesterStats(sem.courses, state.scale, state.mode);
    var gn = C.gradeNeeded(st.weighted, st.units, units, desired, state.scale);
    var head = 'So far in ' + esc(sem.name || 'this semester') + ': <strong>' + C.fmt(st.gpa, 2) +
      '</strong> over ' + trimNum(st.units) + ' units. ';
    if (gn.status === 'secured') {
      box.innerHTML = head + '<span class="good">Already secured</span> — you will reach ' +
        desired.toFixed(2) + ' whatever grade the remaining ' + trimNum(units) + ' unit(s) get.';
    } else if (gn.status === 'impossible') {
      var best = (st.weighted + units * C.SCALES[state.scale].max) / (st.units + units);
      box.innerHTML = head + '<span class="bad">Not reachable:</span> it would need a grade point of ' +
        C.fmt(gn.required, 2) + '. The best semester GPA still possible is <strong class="big">' +
        C.fmt(best, 2) + '</strong> with the top grade.';
    } else {
      box.innerHTML = head + 'You need at least a <strong class="big">' + esc(gn.letter) +
        '</strong> (grade point ' + C.fmt(gn.required, 2) + ' or better) in the remaining ' +
        trimNum(units) + ' unit(s) to reach ' + desired.toFixed(2) + '.';
    }
  }

  /* ---------- events ---------- */
  $('semesters').addEventListener('input', function (ev) {
    var field = ev.target.dataset.field;
    if (!field) return;
    var semEl = ev.target.closest('.semester');
    var si = Number(semEl.dataset.sem);
    if (field === 'sem-name') {
      state.semesters[si].name = ev.target.value;
      var opt = $('gnSemester').options[si];
      if (opt) opt.textContent = ev.target.value || ('Semester ' + (si + 1));
    } else {
      var row = ev.target.closest('.course-row');
      var course = state.semesters[si].courses[Number(row.dataset.course)];
      course[field] = field === 'name' || field === 'grade' ? ev.target.value
        : (ev.target.value === '' ? '' : Number(ev.target.value));
      /* Keep grade and score in step so switching modes keeps the result. */
      if (field === 'score') {
        var g = C.gradeForScore(course.score, state.scale);
        if (g) course.grade = g.letter;
      }
      if (field === 'grade') {
        var gg = C.gradeForLetter(course.grade, state.scale);
        if (gg) course.score = gg.min === 0 ? 35 : gg.min + 5;
      }
    }
    if (state.sample) state.sample = false;
    save(); updateSummary();
  });

  $('semesters').addEventListener('click', function (ev) {
    var action = ev.target.dataset.action;
    if (!action) return;
    var si = Number(ev.target.closest('.semester').dataset.sem);
    if (action === 'add-course') state.semesters[si].courses.push(blankCourse());
    if (action === 'remove-course') {
      var ci = Number(ev.target.closest('.course-row').dataset.course);
      state.semesters[si].courses.splice(ci, 1);
      if (!state.semesters[si].courses.length) state.semesters[si].courses.push(blankCourse());
    }
    if (action === 'remove-semester') {
      if (state.semesters.length <= 1) { toast('Keep at least one semester — use Clear all to start over.'); return; }
      state.semesters.splice(si, 1);
    }
    state.sample = false;
    save(); renderSemesters(); updateSummary();
  });

  $('addSemesterBtn').addEventListener('click', function () {
    state.semesters.push(blankSemester(state.semesters.length + 1));
    state.sample = false;
    save(); renderSemesters(); updateSummary();
  });

  $('scaleSelect').addEventListener('change', function () {
    state.scale = this.value;
    /* Letters that do not exist on the new scale (E on 4.0) become F. */
    state.semesters.forEach(function (sem) {
      sem.courses.forEach(function (c) {
        if (!C.gradeForLetter(c.grade, state.scale)) c.grade = 'F';
      });
    });
    save(); renderSemesters(); renderScaleGuide(); updateSummary();
  });
  $('modeSelect').addEventListener('change', function () {
    state.mode = this.value;
    save(); renderSemesters(); updateSummary();
  });
  ['prevCgpa', 'prevUnits'].forEach(function (id) {
    $(id).addEventListener('input', function () {
      state.prev[id === 'prevCgpa' ? 'cgpa' : 'units'] = this.value === '' ? '' : Number(this.value);
      save(); updateSummary();
    });
  });
  ['targetCgpa', 'targetSemesters', 'targetUnitsPerSem', 'targetUnits'].forEach(function (id) {
    $(id).addEventListener('input', function () { updatePlanner(); });
  });
  $('quickTargets').addEventListener('click', function (ev) {
    var t = ev.target.dataset && ev.target.dataset.target;
    if (!t) return;
    $('targetCgpa').value = Number(t).toFixed(2);
    updatePlanner();
  });
  ['gnSemester', 'gnUnits', 'gnDesired'].forEach(function (id) {
    $(id).addEventListener('input', updateGradeNeeded);
    $(id).addEventListener('change', updateGradeNeeded);
  });

  $('sampleBtn').addEventListener('click', function () {
    if (!confirm('Replace your current entries with the sample data?')) return;
    state = sampleState();
    syncControls(); save(); renderSemesters(); renderScaleGuide(); updateSummary();
    toast('Sample data loaded — it is labelled as sample.');
  });
  function clearAll() {
    state = freshState();
    $('prevCgpa').value = ''; $('prevUnits').value = '';
    save(); renderSemesters(); updateSummary();
    toast('Cleared. Start with your first semester.');
  }
  $('clearBtn').addEventListener('click', function () {
    if (confirm('Clear all semesters and the previous result? This cannot be undone.')) clearAll();
  });
  $('clearSampleBtn').addEventListener('click', clearAll);

  /* ---------- export ---------- */
  function csvText() {
    var lines = [['Semester', 'Course', 'Units', 'Grade', 'Score %', 'Grade point', 'Weighted points']];
    state.semesters.forEach(function (sem) {
      sem.courses.forEach(function (course) {
        var r = C.coursePoint(course, state.scale, state.mode);
        lines.push([sem.name, course.name, course.units,
          r ? r.letter : '', course.score === '' ? '' : course.score,
          r ? r.point : '', r ? r.weighted : '']);
      });
      var st = C.semesterStats(sem.courses, state.scale, state.mode);
      lines.push([sem.name, 'SEMESTER GPA', st.units, '', '', st.gpa === null ? '' : st.gpa.toFixed(2), st.weighted]);
    });
    var t = totals();
    lines.push(['CUMULATIVE', 'CGPA (' + state.scale + ' scale)', t.units, '', '',
                t.cgpa === null ? '' : t.cgpa.toFixed(2), t.weighted]);
    lines.push(['CUMULATIVE', 'Class of degree', '', C.classOfDegree(t.cgpa, state.scale) || '', '', '', '']);
    return lines.map(function (row) {
      return row.map(function (cell) {
        var s = String(cell == null ? '' : cell);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }).join('\r\n');
  }
  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  $('csvBtn').addEventListener('click', function () {
    download(new Blob(['\ufeff' + csvText()], { type: 'text/csv;charset=utf-8' }), 'cgpa-studio-results.csv');
    toast('CSV exported.');
  });
  $('printBtn').addEventListener('click', function () { window.print(); });

  function resultCardCanvas() {
    var t = totals();
    var cv = document.createElement('canvas');
    cv.width = 1080; cv.height = 1350;
    var x = cv.getContext('2d');
    var grad = x.createLinearGradient(0, 0, 1080, 1350);
    grad.addColorStop(0, '#0b3d2e'); grad.addColorStop(0.55, '#0b6e4f'); grad.addColorStop(1, '#123a6b');
    x.fillStyle = grad; x.fillRect(0, 0, 1080, 1350);
    x.fillStyle = 'rgba(255,255,255,0.10)';
    x.beginPath(); x.arc(920, 140, 330, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(90, 1240, 280, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#ffffff'; x.textAlign = 'center';
    x.font = '700 44px system-ui, sans-serif';
    x.fillText('CGPA STUDIO', 540, 130);
    x.font = '400 34px system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,0.85)';
    x.fillText('My cumulative CGPA · ' + state.scale + ' scale', 540, 190);
    x.fillStyle = '#ffffff';
    x.font = '800 300px system-ui, sans-serif';
    x.fillText(C.fmt(t.cgpa, 2), 540, 520);
    x.font = '700 56px system-ui, sans-serif'; x.fillStyle = '#ffd166';
    x.fillText(C.classOfDegree(t.cgpa, state.scale) || '', 540, 620);
    x.font = '400 36px system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,0.9)';
    x.fillText(trimNum(t.units) + ' units · ' + state.semesters.length + ' semester(s)', 540, 690);
    var y = 790;
    x.font = '400 34px system-ui, sans-serif'; x.textAlign = 'left';
    state.semesters.slice(0, 8).forEach(function (sem, si) {
      var st = t.perSemester[si];
      var name = (sem.name || ('Semester ' + (si + 1))).slice(0, 34);
      x.fillStyle = 'rgba(255,255,255,0.92)';
      x.fillText(name, 120, y);
      x.textAlign = 'right';
      x.fillText(C.fmt(st.gpa, 2), 960, y);
      x.textAlign = 'left';
      y += 56;
    });
    if (state.semesters.length > 8) {
      x.fillStyle = 'rgba(255,255,255,0.75)';
      x.fillText('+ ' + (state.semesters.length - 8) + ' more semester(s)', 120, y);
    }
    x.textAlign = 'center'; x.font = '600 32px system-ui, sans-serif';
    x.fillStyle = 'rgba(255,255,255,0.85)';
    x.fillText('cgpa.husli.online', 540, 1280);
    return cv;
  }
  function cardBlob(cb) { resultCardCanvas().toBlob(cb, 'image/png'); }
  $('pngBtn').addEventListener('click', function () {
    cardBlob(function (blob) {
      if (blob) { download(blob, 'cgpa-studio-result.png'); toast('Result card saved as PNG.'); }
    });
  });
  $('shareCardBtn').addEventListener('click', function () {
    cardBlob(function (blob) {
      if (!blob) return;
      var file = new File([blob], 'cgpa-studio-result.png', { type: 'image/png' });
      var t = totals();
      var text = 'My CGPA is ' + C.fmt(t.cgpa, 2) + ' (' +
        (C.classOfDegree(t.cgpa, state.scale) || '') + ') — calculated with CGPA Studio.';
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'My CGPA', text: text }).catch(function () {});
      } else if (navigator.share) {
        navigator.share({ title: 'My CGPA', text: text }).catch(function () {});
        download(blob, 'cgpa-studio-result.png');
      } else {
        download(blob, 'cgpa-studio-result.png');
        toast('Sharing is not available here — PNG saved instead.');
      }
    });
  });

  /* ---------- theme + PWA ---------- */
  $('themeBtn').addEventListener('click', function () {
    var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('cgpa-studio-theme', next); } catch (e) {}
  });

  var deferredInstall = null;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  var isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  window.addEventListener('beforeinstallprompt', function (ev) {
    ev.preventDefault();
    deferredInstall = ev;
    if (!isIOS && !isStandalone) $('installBtn').hidden = false;
  });
  window.addEventListener('appinstalled', function () {
    $('installBtn').hidden = true;
    deferredInstall = null;
    toast('CGPA Studio installed.');
  });
  $('installBtn').addEventListener('click', function () {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    deferredInstall.userChoice.then(function () {
      deferredInstall = null;
      $('installBtn').hidden = true;
    });
  });
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }

  /* ---------- init ---------- */
  function syncControls() {
    $('scaleSelect').value = state.scale;
    $('modeSelect').value = state.mode;
    $('prevCgpa').value = state.prev && state.prev.cgpa !== '' ? state.prev.cgpa : '';
    $('prevUnits').value = state.prev && state.prev.units !== '' ? state.prev.units : '';
  }
  syncControls();
  renderSemesters();
  renderScaleGuide();
  updateSummary();
  save();
})();
