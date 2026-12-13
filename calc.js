/* CGPA Studio — pure calculation core. No DOM. Works in browser + Node (tests). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CgpaCalc = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Nigerian NUC 5.0 scale (default) and a common 4.0 variant.
     Bands are the widely used ones; schools vary — the UI says so. */
  var SCALES = {
    '5.0': {
      max: 5,
      grades: [
        { letter: 'A', point: 5, min: 70 },
        { letter: 'B', point: 4, min: 60 },
        { letter: 'C', point: 3, min: 50 },
        { letter: 'D', point: 2, min: 45 },
        { letter: 'E', point: 1, min: 40 },
        { letter: 'F', point: 0, min: 0 }
      ],
      classes: [
        { min: 4.50, name: 'First Class' },
        { min: 3.50, name: 'Second Class Upper (2:1)' },
        { min: 2.40, name: 'Second Class Lower (2:2)' },
        { min: 1.50, name: 'Third Class' },
        { min: 1.00, name: 'Pass' },
        { min: 0, name: 'Below Pass' }
      ]
    },
    '4.0': {
      max: 4,
      grades: [
        { letter: 'A', point: 4, min: 70 },
        { letter: 'B', point: 3, min: 60 },
        { letter: 'C', point: 2, min: 50 },
        { letter: 'D', point: 1, min: 45 },
        { letter: 'F', point: 0, min: 0 }
      ],
      classes: [
        { min: 3.50, name: 'First Class' },
        { min: 3.00, name: 'Second Class Upper (2:1)' },
        { min: 2.00, name: 'Second Class Lower (2:2)' },
        { min: 1.50, name: 'Third Class' },
        { min: 1.00, name: 'Pass' },
        { min: 0, name: 'Below Pass' }
      ]
    }
  };

  function scaleOf(scale) { return SCALES[scale] || SCALES['5.0']; }

  function gradeForScore(score, scale) {
    var s = parseFloat(score);
    if (!isFinite(s) || s < 0 || s > 100) return null;
    var grades = scaleOf(scale).grades;
    for (var i = 0; i < grades.length; i++) if (s >= grades[i].min) return grades[i];
    return grades[grades.length - 1];
  }

  function gradeForLetter(letter, scale) {
    if (!letter) return null;
    var L = String(letter).trim().toUpperCase();
    var grades = scaleOf(scale).grades;
    for (var i = 0; i < grades.length; i++) if (grades[i].letter === L) return grades[i];
    return null;
  }

  /* A course: {name, units, grade:'A'..'F', score:0-100}. mode: 'grade' | 'score'.
     Returns null when the course cannot be counted (bad units / missing result). */
  function coursePoint(course, scale, mode) {
    if (!course) return null;
    var units = parseFloat(course.units);
    if (!isFinite(units) || units <= 0) return null;
    var g = mode === 'score' ? gradeForScore(course.score, scale)
                             : gradeForLetter(course.grade, scale);
    if (!g) return null;
    return { units: units, point: g.point, letter: g.letter, weighted: units * g.point };
  }

  function semesterStats(courses, scale, mode) {
    var units = 0, weighted = 0, counted = 0;
    (courses || []).forEach(function (c) {
      var r = coursePoint(c, scale, mode);
      if (r) { units += r.units; weighted += r.weighted; counted++; }
    });
    return { units: units, weighted: weighted, counted: counted,
             gpa: units > 0 ? weighted / units : null };
  }

  /* semesters: [{name, courses:[...]}]; prev: {cgpa, units} carry-in or null. */
  function cumulative(semesters, prev, scale, mode) {
    var units = 0, weighted = 0, perSemester = [];
    (semesters || []).forEach(function (sem) {
      var st = semesterStats(sem.courses, scale, mode);
      perSemester.push(st);
      units += st.units; weighted += st.weighted;
    });
    var prevUnits = 0, prevWeighted = 0;
    if (prev) {
      var pu = parseFloat(prev.units), pc = parseFloat(prev.cgpa);
      if (isFinite(pu) && pu > 0 && isFinite(pc) && pc >= 0 && pc <= scaleOf(scale).max) {
        prevUnits = pu; prevWeighted = pu * pc;
      }
    }
    var totalUnits = units + prevUnits;
    var totalWeighted = weighted + prevWeighted;
    return {
      units: totalUnits, weighted: totalWeighted,
      semesterUnits: units, prevUnits: prevUnits,
      cgpa: totalUnits > 0 ? totalWeighted / totalUnits : null,
      perSemester: perSemester
    };
  }

  function classOfDegree(cgpa, scale) {
    if (cgpa === null || cgpa === undefined || !isFinite(cgpa)) return null;
    var classes = scaleOf(scale).classes;
    for (var i = 0; i < classes.length; i++) if (cgpa >= classes[i].min) return classes[i].name;
    return classes[classes.length - 1].name;
  }

  /* Next class boundary above the current CGPA, or null if already First Class. */
  function nextClassTarget(cgpa, scale) {
    if (!isFinite(cgpa)) return null;
    var classes = scaleOf(scale).classes;
    for (var i = classes.length - 1; i >= 0; i--) {
      if (cgpa < classes[i].min) return { name: classes[i].name, min: classes[i].min };
    }
    return null;
  }

  /* Target planner: what average GPA is needed over the remaining units?
     Returns {required, status: 'secured'|'feasible'|'impossible'|'no-remaining',
              maxCgpa, minCgpa}. */
  function targetPlan(currentWeighted, currentUnits, remainingUnits, target, scale) {
    var max = scaleOf(scale).max;
    var rem = parseFloat(remainingUnits);
    if (!isFinite(rem) || rem < 0) rem = 0;
    var total = currentUnits + rem;
    var out = {
      required: null, status: 'no-remaining',
      maxCgpa: total > 0 ? (currentWeighted + rem * max) / total : null,
      minCgpa: total > 0 ? currentWeighted / total : null
    };
    if (rem === 0 || total === 0) return out;
    var required = (target * total - currentWeighted) / rem;
    out.required = required;
    if (required <= 0) out.status = 'secured';
    else if (required <= max) out.status = 'feasible';
    else out.status = 'impossible';
    return out;
  }

  /* Grade-needed: in one semester, given points already earned and the units
     still to be graded, what grade point is needed on those remaining units
     to reach desiredGpa for the semester? */
  function gradeNeeded(earnedWeighted, earnedUnits, remainingUnits, desiredGpa, scale) {
    var max = scaleOf(scale).max;
    var rem = parseFloat(remainingUnits);
    if (!isFinite(rem) || rem <= 0) return { required: null, status: 'no-remaining', letter: null };
    var required = (desiredGpa * (earnedUnits + rem) - earnedWeighted) / rem;
    var status = required <= 0 ? 'secured' : (required <= max ? 'feasible' : 'impossible');
    var letter = null;
    if (status === 'feasible') {
      var grades = scaleOf(scale).grades;
      for (var i = grades.length - 1; i >= 0; i--) {
        if (grades[i].point >= required) { letter = grades[i].letter; break; }
      }
    }
    return { required: required, status: status, letter: letter };
  }

  function fmt(n, dp) {
    if (n === null || n === undefined || !isFinite(n)) return '—';
    return Number(n).toFixed(dp === undefined ? 2 : dp);
  }

  return {
    SCALES: SCALES, gradeForScore: gradeForScore, gradeForLetter: gradeForLetter,
    coursePoint: coursePoint, semesterStats: semesterStats, cumulative: cumulative,
    classOfDegree: classOfDegree, nextClassTarget: nextClassTarget,
    targetPlan: targetPlan, gradeNeeded: gradeNeeded, fmt: fmt
  };
});
