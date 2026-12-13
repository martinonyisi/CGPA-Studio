/* Maths verification with hand-worked examples. Run: node tests/calc.test.js */
'use strict';
const C = require('../calc.js');
let pass = 0, fail = 0;
function eq(name, got, want, eps = 1e-9) {
  const ok = typeof want === 'number' ? Math.abs(got - want) < eps : got === want;
  if (ok) { pass++; } else { fail++; console.error(`FAIL ${name}: got ${got}, want ${want}`); }
}

/* Score bands, 5.0 */
eq('70=A5', C.gradeForScore(70, '5.0').point, 5);
eq('69=B4', C.gradeForScore(69, '5.0').point, 4);
eq('60=B4', C.gradeForScore(60, '5.0').point, 4);
eq('59=C3', C.gradeForScore(59, '5.0').point, 3);
eq('50=C3', C.gradeForScore(50, '5.0').point, 3);
eq('49=D2', C.gradeForScore(49, '5.0').point, 2);
eq('45=D2', C.gradeForScore(45, '5.0').point, 2);
eq('44=E1', C.gradeForScore(44, '5.0').point, 1);
eq('40=E1', C.gradeForScore(40, '5.0').point, 1);
eq('39=F0', C.gradeForScore(39, '5.0').point, 0);
eq('101 invalid', C.gradeForScore(101, '5.0'), null);
eq('-1 invalid', C.gradeForScore(-1, '5.0'), null);
eq('blank invalid', C.gradeForScore('', '5.0'), null);

/* Score bands, 4.0 (no E) */
eq('4.0 70=A4', C.gradeForScore(70, '4.0').point, 4);
eq('4.0 44=F0', C.gradeForScore(44, '4.0').point, 0);
eq('4.0 E invalid', C.gradeForLetter('E', '4.0'), null);
eq('5.0 e lowercase', C.gradeForLetter('e', '5.0').point, 1);

/* Semester GPA, grade mode.
   MTH101 3u A(5)=15, PHY101 2u B(4)=8, GST101 2u C(3)=6, CHM101 3u A(5)=15
   total 44 points / 10 units = 4.40 */
const sem1 = [
  { name: 'MTH101', units: 3, grade: 'A' },
  { name: 'PHY101', units: 2, grade: 'B' },
  { name: 'GST101', units: 2, grade: 'C' },
  { name: 'CHM101', units: 3, grade: 'A' }
];
let st = C.semesterStats(sem1, '5.0', 'grade');
eq('sem1 units', st.units, 10);
eq('sem1 weighted', st.weighted, 44);
eq('sem1 gpa 4.40', st.gpa, 4.4);

/* Semester GPA, score mode (old CGPA-Studio default data):
   Calculus 4u 82->A5=20, Physics 3u 67->B4=12, CS 3u 91->A5=15 => 47/10=4.70 */
st = C.semesterStats([
  { name: 'Calculus I', units: 4, score: 82 },
  { name: 'Physics', units: 3, score: 67 },
  { name: 'CS intro', units: 3, score: 91 }
], '5.0', 'score');
eq('score-mode gpa 4.70', st.gpa, 4.7);

/* Bad rows are excluded, not zeroed */
st = C.semesterStats([
  { name: 'X', units: 0, grade: 'A' },
  { name: 'Y', units: 3, grade: '' },
  { name: 'Z', units: 3, grade: 'B' }
], '5.0', 'grade');
eq('bad rows excluded units', st.units, 3);
eq('bad rows excluded gpa', st.gpa, 4);
eq('empty semester gpa null', C.semesterStats([], '5.0', 'grade').gpa, null);

/* Cumulative across semesters.
   Sem1 44/10. Sem2: 3u B=12, 3u B=12, 2u A=10 => 34/8=4.25.
   Cumulative (44+34)/(10+8)=78/18=4.333... */
const sem2 = [
  { name: 'A', units: 3, grade: 'B' },
  { name: 'B', units: 3, grade: 'B' },
  { name: 'C', units: 2, grade: 'A' }
];
let cum = C.cumulative([{ courses: sem1 }, { courses: sem2 }], null, '5.0', 'grade');
eq('cum units 18', cum.units, 18);
eq('cum cgpa 78/18', cum.cgpa, 78 / 18);
eq('per-semester 2 gpa', cum.perSemester[1].gpa, 4.25);

/* Previous-CGPA carry-in: prev 3.50 over 40 units (=140) + sem1 44/10
   => 184/50 = 3.68 */
cum = C.cumulative([{ courses: sem1 }], { cgpa: 3.5, units: 40 }, '5.0', 'grade');
eq('carry-in units', cum.units, 50);
eq('carry-in cgpa 3.68', cum.cgpa, 3.68);
/* Invalid carry-in ignored */
cum = C.cumulative([{ courses: sem1 }], { cgpa: 9, units: 40 }, '5.0', 'grade');
eq('invalid carry-in ignored', cum.cgpa, 4.4);

/* Class of degree boundaries, 5.0 */
eq('4.50 First', C.classOfDegree(4.50, '5.0'), 'First Class');
eq('4.49 2:1', C.classOfDegree(4.49, '5.0'), 'Second Class Upper (2:1)');
eq('3.50 2:1', C.classOfDegree(3.50, '5.0'), 'Second Class Upper (2:1)');
eq('3.49 2:2', C.classOfDegree(3.49, '5.0'), 'Second Class Lower (2:2)');
eq('2.40 2:2', C.classOfDegree(2.40, '5.0'), 'Second Class Lower (2:2)');
eq('2.39 Third', C.classOfDegree(2.39, '5.0'), 'Third Class');
eq('1.50 Third', C.classOfDegree(1.50, '5.0'), 'Third Class');
eq('1.00 Pass', C.classOfDegree(1.00, '5.0'), 'Pass');
eq('0.99 Below', C.classOfDegree(0.99, '5.0'), 'Below Pass');
eq('null class', C.classOfDegree(null, '5.0'), null);
eq('4.0 scale 3.50 First', C.classOfDegree(3.50, '4.0'), 'First Class');
eq('next target from 4.33', C.nextClassTarget(4.333, '5.0').min, 4.5);
eq('next target First = null', C.nextClassTarget(4.9, '5.0'), null);

/* Target planner.
   Current 78 points / 18 units. 22 units left, target 4.50:
   required = (4.5*40 - 78)/22 = (180-78)/22 = 102/22 = 4.6363 feasible.
   Max CGPA = (78+110)/40 = 4.70. Min = 78/40 = 1.95. */
let plan = C.targetPlan(78, 18, 22, 4.50, '5.0');
eq('plan required 102/22', plan.required, 102 / 22);
eq('plan feasible', plan.status, 'feasible');
eq('plan max 4.70', plan.maxCgpa, 4.7);
eq('plan min 1.95', plan.minCgpa, 1.95);
/* Impossible: target 4.90 needs (196-78)/22 = 5.36 > 5 */
plan = C.targetPlan(78, 18, 22, 4.90, '5.0');
eq('plan impossible', plan.status, 'impossible');
/* Secured: target 1.90 needs (76-78)/22 < 0 */
plan = C.targetPlan(78, 18, 22, 1.90, '5.0');
eq('plan secured', plan.status, 'secured');
/* No remaining units */
plan = C.targetPlan(78, 18, 0, 4.50, '5.0');
eq('plan no-remaining', plan.status, 'no-remaining');
eq('plan no-remaining max=current', plan.maxCgpa, 78 / 18);

/* Grade-needed.
   Earned 30 points over 8 units; one 2-unit course left; want semester 4.00:
   required = (4.0*10 - 30)/2 = 5.0 -> need an A. */
let gn = C.gradeNeeded(30, 8, 2, 4.00, '5.0');
eq('grade-needed required 5', gn.required, 5);
eq('grade-needed letter A', gn.letter, 'A');
eq('grade-needed feasible', gn.status, 'feasible');
/* Want 3.60: (36-30)/2 = 3.0 -> a C is enough */
gn = C.gradeNeeded(30, 8, 2, 3.60, '5.0');
eq('grade-needed C', gn.letter, 'C');
/* Want 4.20: (42-30)/2 = 6 > 5 impossible */
gn = C.gradeNeeded(30, 8, 2, 4.20, '5.0');
eq('grade-needed impossible', gn.status, 'impossible');
/* Already secured: earned 40/8, want 3.0 with 2 units left: (30-40)/2 < 0 */
gn = C.gradeNeeded(40, 8, 2, 3.00, '5.0');
eq('grade-needed secured', gn.status, 'secured');

console.log(`calc.test.js: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
