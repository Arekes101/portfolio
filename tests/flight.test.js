import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crossing, fly, headingOf, lean, turnTo, wander, wedge } from '../src/scenes/plan/flight.js';

const near = (a, b, allowed = 1e-9) => assert.ok(Math.abs(a - b) < allowed, `${a} is not ${b}`);
const [WIDTH, HEIGHT] = [1440, 810];

test('a turn takes the short way round', () => {
  near(turnTo(0, 1), 1);
  near(turnTo(0.1, Math.PI * 2 - 0.1), -0.2);
  near(turnTo(Math.PI * 6, 0.5), 0.5);
});

test('the heading is 0 for up and a quarter turn for right', () => {
  near(headingOf(0, -3), 0);
  near(headingOf(3, 0), Math.PI / 2);
  near(Math.abs(headingOf(0, 3)), Math.PI);
});

test('the plane reaches a goal and then circles around it', () => {
  let plane = { x: 0, y: 0, heading: Math.PI };
  const goal = { x: 600, y: -300 };
  const away = () => Math.hypot(plane.x - goal.x, plane.y - goal.y);
  let nearest = Infinity;
  for (let i = 0; i < 600; i += 1) {
    plane = fly(plane, goal, 1 / 60, 200);
    nearest = Math.min(nearest, away());
  }
  assert.ok(nearest < 90, `it came no nearer than ${nearest}`);
  assert.ok(away() < 260, `it is ${away()} away after ten seconds`);
});

test('without a pointer it stays inside its box', () => {
  const box = { x: 100, y: 50, width: 400, height: 300 };
  for (let seconds = 0; seconds < 20; seconds += 0.1) {
    const { x, y } = wander(seconds, box);
    assert.ok(x > 100 && x < 500 && y > 50 && y < 350);
  }
});

test('it leans into a curve and lies flat again on a straight way', () => {
  let pose = { heading: 0, bank: 0 };
  pose = lean(pose, 1, 1 / 60);
  assert.ok(pose.bank > 0);
  for (let i = 0; i < 120; i += 1) pose = lean(pose, 1, 1 / 60);
  near(pose.heading, 1, 0.001);
  near(pose.bank, 0, 0.01);
});

test('the wedge hides the next scene at first and shows all of it at the end', () => {
  const inside = (points, x, y) => points.reduce((odd, [ax, ay], i) => {
    const [bx, by] = points.at(i - 1);
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd;
  }, false);
  const corners = [[1, 1], [WIDTH - 1, 1], [WIDTH - 1, HEIGHT - 1], [1, HEIGHT - 1], [WIDTH / 2, HEIGHT / 2]];
  const count = (t, width, height) => {
    const points = wedge(crossing(t, width, height).tip, width, height);
    return corners.filter(([x, y]) => inside(points, (x / WIDTH) * width, (y / HEIGHT) * height)).length;
  };
  for (const [width, height] of [[WIDTH, HEIGHT], [390, 844], [820, 1180], [2560, 1080]]) {
    assert.equal(count(0, width, height), 0, `${width} by ${height} at the start`);
    assert.equal(count(1, width, height), 5, `${width} by ${height} at the end`);
  }
});

test('the plane never flies back while it crosses the window', () => {
  let last = -Infinity;
  for (let t = 0; t <= 1; t += 0.02) {
    const { x } = crossing(t, WIDTH, HEIGHT).tip;
    assert.ok(x > last);
    last = x;
  }
});
