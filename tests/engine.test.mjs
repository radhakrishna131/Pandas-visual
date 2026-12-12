import assert from 'node:assert/strict';
import { buildLesson, evalPandas } from '../src/engine.js';
import { buildScene, measureBounds } from '../src/scene.js';
import { LESSONS, COURSE } from '../src/lessons.js';

let stepCount = 0;

for (const lesson of LESSONS) {
  const built = buildLesson(lesson);
  assert.equal(built.models.length, lesson.steps.length, `Lesson ${lesson.id} model count mismatch`);

  for (const arr of ['stack', 'row']) {
    const b = measureBounds(built, arr);
    assert.ok(Number.isFinite(b.x0) && Number.isFinite(b.x1) && b.x1 > b.x0, `${lesson.id} invalid bounds (${arr})`);
  }

  for (const model of built.models) {
    stepCount++;
    assert.ok(model.title && model.body, `Missing title/body in ${lesson.id}:${model.index}`);
    assert.ok(model.ui && Array.isArray(model.ui.items), `Invalid UI model in ${lesson.id}:${model.index}`);
    const scene = buildScene(built, model, 'stack');
    assert.ok(scene.nodes.length >= 3, `Expected zone nodes in ${lesson.id}:${model.index}`);
    // Verify all link endpoints refer to existing nodes in the scene
    const nodeKeys = new Set(scene.nodes.map((n) => n.key));
    for (const lk of scene.links) {
      assert.ok(nodeKeys.has(lk.from.node), `Missing link source ${lk.from.node} in ${lesson.id}:${model.index}`);
      assert.ok(nodeKeys.has(lk.to.node), `Missing link target ${lk.to.node} in ${lesson.id}:${model.index}`);
    }
  }
}

// Verify specific pandas semantics
const appDf = buildLesson(LESSONS.find((l) => l.id === 'app-df'));
assert.equal(appDf.models[2].result.count, 6);
assert.equal(appDf.models[3].result.rows[0].get('products.price'), 40, 'Stale step should keep old price');
assert.equal(appDf.models[4].result.rows[0].get('products.price'), 35, 'Re-run step should pick up mutated price');
assert.equal(appDf.models[4].result.count, 7, 'Re-run step should include pushed Vase');

const melt = buildLesson(LESSONS.find((l) => l.id === 'melt-pivot'));
assert.equal(melt.models[1].result.count, 6, '2 products x 3 months = 6 melted rows');

const gbTransform = buildLesson(LESSONS.find((l) => l.id === 'groupby-transform'));
assert.equal(gbTransform.models[0].result.count, 3, '.agg() collapses to 3 groups');
assert.equal(gbTransform.models[1].result.count, 6, '.transform() preserves all 6 rows');
assert.equal(gbTransform.models[1].result.bands, true, '.transform() renders partition bands');

const gbDropna = buildLesson(LESSONS.find((l) => l.id === 'groupby-dropna'));
assert.equal(gbDropna.models[0].result.count, 1, 'default dropna=True drops NaN group');
assert.equal(gbDropna.models[1].result.count, 2, 'dropna=False keeps NaN group');

const exp = buildLesson(LESSONS.find((l) => l.id === 'explode-lists'));
assert.equal(exp.models[0].result.count, 4, '.explode() expands 2 rows x 2 tags = 4 rows');

assert.equal(COURSE.length, 9, 'Expected 9 chapters');
assert.equal(LESSONS.length, 50, 'Expected 50 lessons');

console.log(`PASS: ${COURSE.length} chapters, ${LESSONS.length} lessons, ${stepCount} steps verified.`);
