// 用 node check.mjs 测试单文件网页内的查表函数，不依赖浏览器或第三方包。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
function section(start, end) {
  const i = html.indexOf(start);
  const j = html.indexOf(end, i);
  assert(i >= 0 && j > i, start);
  return html.slice(i, j);
}

const { itemsFor, scoreItem, levelOf, bjLook, BJ_S2 } = runInNewContext([
  section("const SC =", "/* ================= LOGIC-END"),
  section("const BJ_S1_COLS =", "const BJ_Q2_OPTS ="),
  "({ itemsFor, scoreItem, levelOf, bjLook, BJ_S2 })"
].join("\n"));

// 独立期望值取自表 1-3、1-4 的满分线，顺序为小学、初中、高中、大学。
const grades = "p1 p2 p3 p4 p5 p6 j1 j2 j3 s1 s2 s3 u1 u2 u3 u4".split(" ");
const vital = {
  m: [1700,2000,2300,2600,2900,3200,3640,3940,4240,4540,4740,4940,5040,5040,5140,5140],
  f: [1400,1600,1800,2000,2250,2500,2750,2900,3050,3150,3250,3350,3400,3400,3450,3450]
};
for (const sex of ["m", "f"]) {
  grades.forEach((g, i) => {
    const score = v => scoreItem({id:"vital"}, g, sex, {vital:v}).score;
    const value = vital[sex][i];
    assert.equal(itemsFor(g, sex).reduce((s, item) => s + item.w, 0), 100);
    assert.equal(score(value), 100, g + sex);
    assert.equal(score(value - 1), 95, g + sex);
  });
}

for (const [situp, bonus] of [[56,0],[57,0],[58,1],[60,2],[66,7],[69,10],[70,10]]) {
  assert.equal(scoreItem({id:"situp"}, "u1", "f", {situp}).bonus, bonus);
}
// 大一男、女生分别比满分线快 4 秒、5 秒时首次加分。
for (const [sex, baseline, first, maximum] of [["m", 197, 4, 35], ["f", 198, 5, 50]]) {
  for (const [cut, expected] of [[0, 0], [first - 1, 0], [first, 1], [maximum, 10], [maximum + 1, 10]]) {
    const seconds = baseline - cut;
    const input = { endurMin: Math.floor(seconds / 60), endurSec: seconds % 60 };
    assert.equal(scoreItem({id: "endur"}, "u1", sex, input).bonus, expected, sex + " " + cut);
  }
}

for (const [points, grade] of [[59.9,"fail"],[60,"pass"],[79.9,"pass"],[80,"good"],[89.9,"good"],[90,"excellent"]]) {
  assert.equal(levelOf(points, false).key, grade);
}
for (const [column, seconds] of [[10,145],[11,160]]) {
  assert.equal(bjLook(BJ_S2, column, "mmss", seconds - 1), 6);
  assert.equal(bjLook(BJ_S2, column, "mmss", seconds), 6);
  assert.equal(bjLook(BJ_S2, column, "mmss", seconds + 1), 5.5);
}
console.log("已核对 32 组肺活量边界和权重、女生仰卧起坐及男女耐力跑附加分、等级与北京游泳分档");
